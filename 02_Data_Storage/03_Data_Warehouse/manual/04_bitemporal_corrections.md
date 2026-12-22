# Hai trục thời gian · khi nguồn sửa lại quá khứ

**Đơn ngày 10/05 thuộc khu vực nào?** Hôm đó hệ thống báo miền Bắc. Ngày 15/05 nguồn xác nhận khách đã chuyển vào miền Nam từ 08/05. Người đối soát muốn dựng lại số đã gửi ngày 12/05. Người phân tích muốn số đúng theo thông tin hiện biết. Cả hai đều cần cùng một đơn, nhưng cần hai mốc quan sát khác nhau.

## Phân biệt bốn đồng hồ

| Trường minh họa | Trả lời câu hỏi |
| --- | --- |
| `sold_on` | Khi nào phát sinh giao dịch? |
| `valid_from, valid_to` | Trong kỳ nghiệp vụ nào địa chỉ này có hiệu lực? |
| `known_from, known_to` | Trong khoảng nào hệ thống coi phiên bản này là đúng? |
| `published_at` | Lúc nào người dùng thực sự đọc được báo cáo dựa trên tập dữ liệu đó? |

Dùng khoảng nửa mở ở cả hai trục. Trong ví dụ đơn giản, mỗi ngày có tối đa một lần đổi tại đầu ngày. Khi nguồn thay đổi trong ngày, dùng timestamp có múi giờ và quy tắc sắp xếp phiên bản cùng thời điểm.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["01/05 · tin rằng Bắc có hiệu lực từ 01/05"] --> B["12/05 · báo cáo đơn ngày 10 thuộc Bắc"]
  B --> C["15/05 · nhận đính chính hiệu lực 08/05"]
  C --> D["Khép thời gian biết của bản cũ tại 15/05"]
  C --> E["Bản hiện biết · Bắc từ 01 đến trước 08"]
  C --> F["Bản hiện biết · Nam từ 08 trở đi"]
  D --> G["Tái hiện báo cáo 12/05"]
  F --> H["Tính lại đơn 10/05 theo mốc 16/05"]
```

## Tái hiện hai câu trả lời bằng DuckDB

```sql
WITH history(customer_id, region, v0, v1, k0, k1) AS (
  VALUES (7, 'Bac', DATE '2026-05-01', NULL,
                    DATE '2026-05-01', DATE '2026-05-15'),
         (7, 'Bac', DATE '2026-05-01', DATE '2026-05-08',
                    DATE '2026-05-15', NULL),
         (7, 'Nam', DATE '2026-05-08', NULL,
                    DATE '2026-05-15', NULL)
), orders(id, customer_id, sold_on, amount) AS (
  VALUES (101, 7, DATE '2026-05-10', 250)
), cuts(as_of) AS (
  VALUES (DATE '2026-05-12'), (DATE '2026-05-16')
)
SELECT c.as_of, o.id, h.region, o.amount
FROM orders o CROSS JOIN cuts c
LEFT JOIN history h
  ON h.customer_id = o.customer_id
 AND o.sold_on >= h.v0 AND (o.sold_on < h.v1 OR h.v1 IS NULL)
 AND c.as_of >= h.k0 AND (c.as_of < h.k1 OR h.k1 IS NULL)
ORDER BY c.as_of
```

Đơn 101 thuộc Bắc ở mốc 12/05 và Nam ở mốc 16/05. Mỗi ảnh có tổng 250. Cộng cả hai ảnh thành 500 sẽ đếm một giao dịch hai lần. Ví dụ giả định fact đã biết trước cả hai mốc và không bị sửa. Khi fact cũng có phiên bản, cần chọn phiên fact theo cùng cutoff trước khi JOIN.

## Quy trình sửa và phạm vi phải tính lại

1. Ghi nhận bằng chứng đính chính và ID nguồn. Nếu cùng ID đã xử lý, so nội dung và dừng khi mâu thuẫn.
2. Trong một giao dịch, đóng khoảng biết của bản cũ và thêm hai khoảng hiệu lực mới. Tại mỗi mốc biết, một khách chỉ được có tối đa một vùng cho một ngày nghiệp vụ. Hai khoảng hiệu lực có thể trùng nhau nếu khoảng biết không giao nhau.
3. Tính chênh ở grain đơn. Ngày 10/05, Bắc giảm 250 và Nam tăng 250. Tổng công ty đổi 0. Kiểm cả hai nhóm, không chỉ tổng cuối.
4. Nếu báo cáo tuần dùng ngày 10/05, xác định mọi cửa sổ có chứa ngày đó. Với tổng trượt 7 ngày gồm cả ngày cuối, riêng ngày 10 ảnh hưởng các mốc kết thúc từ 10 đến 16. Trường hợp có thêm đơn sau ngày 08 cần mở rộng theo từng đơn thực bị ảnh hưởng.
5. Ghi lại cutoff, phiên mapping và phiên metric khi công bố. Giữ bản đã gửi cho đối soát. Nếu muốn tái tạo chính xác màn hình người dùng, cần thêm lịch sử phát hành và bộ lọc.

### Khi nào SCD2 đơn giản là đủ?

Nếu chỉ cần thấy các phiên bản từng được quan sát và nguồn không sửa hiệu lực về trước, một chuỗi lịch sử thường đã đủ. [dbt snapshots](https://docs.getdbt.com/docs/build/snapshots) giúp lưu thay đổi quan sát được. Khi nguồn báo muộn, thời điểm nguồn nói rằng dữ liệu có hiệu lực, thời điểm pipeline nhận được và thời điểm đã công bố cần được xác định riêng. Snapshot hằng ngày cũng có thể bỏ lỡ nhiều thay đổi trong một ngày.

**Áp dụng vào hai dự án.** Với [LapLapTech](../../../07_LapLapTech_Pipeline/06_Ingestion_And_Modeling/README.md), dùng catalog hiện tại có thể khiến lịch sử quan tâm theo hãng đổi sau khi sửa danh mục. Với [Stock](../../../08_Stock_Prediction/06_Ingestion_And_Modeling/README.md), lịch sử mapping tài sản không tự lưu mọi phiên giá. Cần chứng minh receipt nào đã có trước giờ phân tích. Đây là đề xuất mở rộng cho yêu cầu tái hiện quá khứ.

[Dimension dùng chung](02_shared_dimensions_and_history.md) · [Viết truy vấn theo cutoff](../../../09_DE_Interview/10_live_coding.md)
