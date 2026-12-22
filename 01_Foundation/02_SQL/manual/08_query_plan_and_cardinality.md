# Đọc execution plan từ chỗ sai số dòng đầu tiên

Một báo cáo ngày chỉ trả 200 dòng nhưng quét 12 triệu event. Thêm index có giúp không? Cần biết truy vấn đang lấy quá nhiều dòng từ ổ đĩa, lặp phép JOIN hay tạo quá nhiều dòng rồi mới gộp. Mục tiêu đầu tiên là xác nhận câu truy vấn trả đúng grain.

## 1. Đọc plan theo hai chiều

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart BT
  A["Scan event · lọc tenant và ngày"] --> B["Join mapping"]
  M["Scan dimension · vùng hiệu lực"] --> B
  B --> C["Aggregate theo ngày và ngành"]
  C --> D["Sort và trả kết quả"]
```

Đọc từ dưới lên để xem mỗi node nhận bao nhiêu dòng. Đọc từ đầu ra ngược về nguồn để hỏi cột và dòng nào thực sự cần thiết. Ghi cả giá trị tham số, thời điểm đo, trạng thái cache, phiên bản thống kê và số truy vấn đang chạy.

| Node minh họa | Ước lượng mỗi lần | Thực tế mỗi lần | Loops | Cần hỏi |
| --- | ---: | ---: | ---: | --- |
| Scan giao dịch | 100 | 10.000 | 1 | Tenant này có tỷ trọng dữ liệu cao bất thường? |
| Tra mapping bằng index | 1 | 3 | 10.000 | Mỗi giao dịch khớp nhiều phiên bản hay đang nối sai khóa? |
| Nested loop | 100 | 30.000 | 1 | Chênh 300 lần đã hình thành ở hai đầu vào |
| Aggregate | 80 | 200 | 1 | Đúng số nhóm có che tổng tiền bị nhân? |

Trong plan PostgreSQL, actual rows và actual time của node chạy lặp là số trung bình mỗi vòng. Dòng thứ hai cho khoảng 30.000 dòng trả ra qua các lần tra, có thể có làm tròn. Thời gian node cha thường bao hàm công việc node con. Không cộng toàn bộ các dòng thời gian để suy ra thời gian cuối. Xem [PostgreSQL 16 về EXPLAIN](https://www.postgresql.org/docs/16/using-explain.html).

## 2. Tách lỗi grain khỏi lỗi hiệu năng

Giả sử mỗi giao dịch chỉ thuộc một ngành. Bảng ngành có ba phiên bản cùng mã. JOIN chỉ bằng mã cho ba dòng trên mỗi giao dịch. Nếu ba bản vẫn cùng ngành, GROUP BY có thể vẫn trả 200 nhóm trong khi tổng tiền gấp ba. Sửa điều kiện thời gian trước. Khi mapping có khoảng chồng, cần báo xung đột.

```sql
WITH facts(id, sku, sold_at, amount) AS (
  VALUES (1, 'X', DATE '2026-06-01', 100),
         (2, 'X', DATE '2026-06-02', 200),
         (3, 'Y', DATE '2026-06-02', 300)
), dim(sku, valid_from, valid_to) AS (
  VALUES ('X', DATE '2026-05-01', DATE '2026-06-03'),
         ('X', DATE '2026-06-02', DATE '2026-07-01')
), matches AS (
  SELECT f.id, f.amount, COUNT(d.sku) AS versions
  FROM facts f LEFT JOIN dim d
    ON f.sku = d.sku AND f.sold_at >= d.valid_from
   AND (f.sold_at < d.valid_to OR d.valid_to IS NULL)
  GROUP BY f.id, f.amount
)
SELECT id, amount, versions FROM matches
WHERE versions <> 1 ORDER BY id
```

Kết quả cần điều tra là ID 2 khớp hai phiên bản và ID 3 không khớp. Giả định đã kiểm ID fact duy nhất từ trước. Nếu quy tắc cho phép chưa biết ngành, gán nhóm riêng và báo số dòng chưa khớp. Dùng INNER JOIN quá sớm sẽ che chính ID 3.

## 3. Chọn thay đổi theo dấu hiệu

| Dấu hiệu | Giả thuyết | Phép thử có thể bác bỏ |
| --- | --- | --- |
| Quét cả bảng, phần lớn dòng bị lọc | Khoảng thời gian hoặc cột dẫn đầu của index chưa hợp | So cùng kỳ cho tenant nhỏ và lớn. Kiểm lượng trang đọc, điều kiện index và phần lọc sau scan |
| Ước lượng lệch chỉ ở một nhóm | Phân bố lệch, cột có tương quan hoặc thống kê cũ | So ước lượng và thực tế theo nhiều tham số, kiểm thống kê trước khi thay plan |
| Hash có nhiều batch hoặc sort ghi đĩa | Dữ liệu trung gian quá rộng, JOIN nhân dòng, ít bộ nhớ mỗi phép | Thu hẹp cột và tập dòng trước, so byte tạm. Ước tính nhiều phép cùng chạy trước khi tăng RAM |
| Nhanh khi chạy riêng, chậm khi BI đồng thời | Hàng đợi, tranh chấp I/O, lock hoặc kết nối | So thời gian đợi với execution, số phiên và p95 cùng khung giờ |

Với B-tree `(tenant_id, event_ts)`, điều kiện bằng trên tenant và khoảng ngày trên event_ts thường cho phạm vi hẹp. Báo cáo quét toàn bộ tenant theo một ngày có đường truy cập khác. Nếu phải đọc phần lớn bảng, đọc tuần tự có thể hợp lý hơn. Index cũng tốn dung lượng và chi phí ghi. [PostgreSQL về index nhiều cột](https://www.postgresql.org/docs/16/indexes-multicolumn.html).

**Thứ tự đo lại** — giữ đầu vào cố định, so tập khóa và tổng tiền, đo đọc đĩa và dữ liệu tạm, rồi lặp ở mức đồng thời thực tế. EXPLAIN ANALYZE thực sự chạy câu lệnh. Chỉ dùng truy vấn phù hợp phạm vi kiểm thử trên môi trường được phép.

[JOIN và cardinality](02_joins_for_analysis.md) · [Luyện trả lời Q09–Q16](../../../09_DE_Interview/02_sql_modeling.md)
