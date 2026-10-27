# 01 · Query, grain và JOIN: hiểu tập rows trước

**Input:** câu hỏi, tables/source samples và time/metric scope. **Output:** query có output grain rõ, giữ đúng số đo và giải thích được từng bước. Ví dụ SELECT tự chứa dưới đây dùng cú pháp chung của PostgreSQL và SQLite hiện đại; không cần bảng có sẵn.

## 1. Logical flow khác physical execution

| Bước logic | Tập dữ liệu thay đổi thế nào? | Điểm DE cần chú ý |
| --- | --- | --- |
| `FROM` / `JOIN ... ON` | Kết hợp các rows theo điều kiện match | Cardinality và unmatched rows xuất hiện từ đây |
| `WHERE` | Giữ rows có predicate TRUE | FALSE và UNKNOWN bị loại; chưa aggregate |
| `GROUP BY` / aggregates | Gom rows thành grain nhóm | Measures phải đúng grain trước khi cộng |
| `HAVING` | Lọc kết quả nhóm | Khác lọc từng source row |
| Window calculations | Tính qua nhóm/thứ tự sau phần group/filter liên quan | Thường giữ grain rows còn lại |
| `SELECT` / `DISTINCT` | Chọn expressions, có thể khử các output rows bằng nhau | DISTINCT không sửa model grain sai |
| `ORDER BY` / `LIMIT` | Sắp output và giới hạn | Không có ORDER BY thì không cam kết thứ tự |

Đây là mental model về ngữ nghĩa; optimizer có thể đổi scan/JOIN/pushdown để thực thi hiệu quả mà vẫn giữ kết quả. Không dựa vào thứ tự viết predicates để bảo đảm một phép cast nguy hiểm luôn được bỏ qua.

## 2. Grain trước, key sau

Grain mô tả một dòng ghi nhận **sự kiện hoặc trạng thái nào**: order line, payment, SKU/kho/ngày. Key nhận diện dòng trong scope; `order_id` có thể chỉ unique trong shop. Một sample không duplicate chưa chứng minh identity dài hạn.

| Grain | Measure có thể cộng | Lỗi điển hình |
| --- | --- | --- |
| Một order line | Line amount cùng currency/scope | Cộng order total lặp trên mỗi line |
| Một payment transaction | Amount theo transaction/status đã chốt | Đồng nhất collected payments với sales |
| SKU/kho/ngày snapshot | Balance qua SKU/kho cùng thời điểm | Cộng balances nhiều ngày thành tồn hiện tại |
| Một session | Session flags/numerators theo rule | COUNT events thay số sessions |

## 3. JOIN và fan-out

Một order có 2 items và 2 payments. JOIN theo order tạo 4 rows: mỗi item gặp cả hai payments. Phép JOIN hợp lệ về cú pháp vẫn có thể sai metric.

```sql
WITH items(order_id, line_id, amount) AS (
    VALUES ('O1', 'L1', 100), ('O1', 'L2', 50)
), payments(order_id, payment_id) AS (
    VALUES ('O1', 'P1'), ('O1', 'P2')
)
SELECT COUNT(*) AS joined_rows, SUM(i.amount) AS wrong_sales
FROM items AS i
JOIN payments AS p ON i.order_id = p.order_id;
-- Expected: 4 rows; wrong_sales = 300; sales đúng = 150.
```

Cách dùng đúng: xác nhận N:1 enrichment, hoặc aggregate facts về grain chung trước khi ghép. `LEFT JOIN` chỉ giữ phía trái; nó không ép phía phải unique. `SUM(DISTINCT amount)` khử giá trị bằng nhau, không phân biệt hai giao dịch thật cùng số tiền.

`COUNT(*)` đếm output rows; `COUNT(p.payment_id)` bỏ NULL; `COUNT(DISTINCT order_id)` có thể đếm orders nhưng không sửa SUM đã bị nhân. Theo dõi cả keys/coverage lẫn totals; một metric tình cờ khớp không chứng minh JOIN đúng.

## 4. NULL và vị trí đặt predicate

NULL có thể là unknown, absent hoặc not-applicable theo contract. So `column = NULL` không phải phép kiểm tra null; dùng `IS NULL`. `COALESCE(cost, 0)` chỉ đúng nếu thiếu record thật sự có nghĩa cost bằng 0.

Đặt điều kiện của bảng phải trong `WHERE` có thể làm LEFT JOIN loại rows không match. Ví dụ so hai cách:

```sql
WITH orders(order_id) AS (
    VALUES ('O1'), ('O2')
), payments(order_id, payment_id, status) AS (
    VALUES ('O1', 'P1', 'success'), ('O1', 'P2', 'failed')
), filter_in_on AS (
    SELECT o.order_id, p.payment_id
    FROM orders AS o
    LEFT JOIN payments AS p
      ON o.order_id = p.order_id AND p.status = 'success'
), filter_in_where AS (
    SELECT o.order_id, p.payment_id
    FROM orders AS o
    LEFT JOIN payments AS p ON o.order_id = p.order_id
    WHERE p.status = 'success'
)
SELECT 'ON' AS placement, COUNT(*) AS rows_kept, COUNT(payment_id) AS paid
FROM filter_in_on
UNION ALL
SELECT 'WHERE', COUNT(*), COUNT(payment_id) FROM filter_in_where;
-- Expected: ON = 2 rows/1 paid; WHERE = 1 row/1 paid.
```

O2 được giữ ở cách ON với payment NULL. Có tính sales cho O2 hay không vẫn do business contract, không do JOIN tự quyết định.

## 5. CTE để diễn đạt ranh giới, window để diễn đạt thứ tự

CTE đặt tên cho từng biến đổi và grain. Nó không mặc định là bảng lưu lâu dài hay luôn materialize; PostgreSQL có thể fold/materialize tùy query và cấu hình hỗ trợ.

`ROW_NUMBER` dùng cho winner/dedup; `LAG` so mốc trước; window `SUM` cho running totals. Window khác GROUP BY: nó thường tính thêm một giá trị trên mỗi row còn lại, không gộp tất cả rows thành một nhóm.

```sql
WITH versions(order_id, source_version, loaded_at, status) AS (
    VALUES ('O1', 2, '2026-10-26T08:00:00Z', 'paid'),
           ('O1', 1, '2026-10-26T09:00:00Z', 'created'),
           ('O2', 1, '2026-10-26T08:00:00Z', 'created')
), ranked AS (
    SELECT *, ROW_NUMBER() OVER (
        PARTITION BY order_id
        ORDER BY source_version DESC, loaded_at DESC
    ) AS rn
    FROM versions
)
SELECT order_id, source_version, status
FROM ranked WHERE rn = 1 ORDER BY order_id;
-- Expected: O1/version 2/paid; O2/version 1/created.
```

Source version ở ví dụ đáng tin; arrival muộn không được ghi đè version mới bằng version cũ. Nếu ordering fields vẫn tie, cần identity/tie-break có nghĩa hoặc xử lý conflict. Deterministic chỉ giúp lặp lại kết quả; không chứng minh winner đúng nghiệp vụ. Hai payload khác nhau cùng source version không nên âm thầm chọn tùy ý.

Với running totals, khai báo `PARTITION BY`, thứ tự và frame, chẳng hạn `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Peer rows cùng timestamp có thể cho hành vi khác giữa frame ROWS/RANGE; thêm tie-break khi thứ tự thực sự có ý nghĩa.

## 6. Money, time và denominator

- Tiền dùng integer đơn vị nhỏ hoặc PostgreSQL `numeric` với precision/scale phù hợp; chốt currency, rounding và giới hạn giá trị. `double precision` là số gần đúng, không phải lựa chọn mặc định cho đối soát tiền.
- Tính rate từ tổng numerator/denominator cùng scope; `AVG` rates của các nhóm có mẫu số khác nhau không phải rate toàn bộ. Chia 0 cần policy rõ.
- Phân biệt event/business time, source update time, load time và report as-of. Timezone/cutoff quyết định ngày nghiệp vụ, không lấy ngày extract thay ngày bán.
- Khoảng `[start, end)` thường giúp kỳ liên tiếp không overlap; nguồn/metric phải thống nhất boundaries và dữ liệu đủ kỳ.
- PostgreSQL `timestamp with time zone` biểu diễn instant, không giữ nguyên tên timezone của input; business timezone vẫn cần contract riêng.

## Điều kiện hiểu đủ

Bạn nói được grain trước/sau mỗi CTE; giải thích row loss/fan-out/NULL; nêu ordering và frame của windows; giữ đúng currency/time/denominator. Một câu query cần đồng thời đúng ngữ nghĩa và phù hợp execution cost.

Nguồn chính thức: [Table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html), [CTEs](https://www.postgresql.org/docs/current/queries-with.html), [Window functions](https://www.postgresql.org/docs/current/tutorial-window.html), [Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html), [Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html). Đối chiếu **26/10/2026**.

Tiếp: [02 · JOIN cho phân tích](02_joins_for_analysis.md), rồi [03 · Window functions](03_windows_for_analysis.md) để đi từ khái niệm nền sang các quyết định phân tích cụ thể.
