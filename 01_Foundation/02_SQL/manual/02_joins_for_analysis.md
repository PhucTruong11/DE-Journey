# 02 · JOIN cho phân tích: giữ đúng đối tượng và số đo

**Input:** câu hỏi, grain/keys của từng bảng, phạm vi đủ dữ liệu và time policy. **Output:** tập rows có cardinality dự kiến, biết rows nào được giữ/bị loại và measures nào vẫn cộng được. Bài này đi sâu phần JOIN của [bài 01](01_query_and_grain.md); không học JOIN bằng cách chỉ nhớ hình Venn.

## 1. Chọn phép kết hợp theo câu hỏi

| Nhu cầu | Cách diễn đạt | Điều phải kiểm chứng |
| --- | --- | --- |
| Chỉ lấy giao dịch có dimension hợp lệ | `INNER JOIN` | Rows bị loại có nằm trong policy không? |
| Giữ mọi order, bổ sung payment nếu có | `LEFT JOIN` | Phía phải có bao nhiêu matches/order? |
| Đối soát hai tập keys, giữ thiếu ở cả hai phía | `FULL OUTER JOIN` | Phân biệt missing record với amount NULL |
| Tạo mọi tổ hợp ngày × kênh trong scope nhỏ | `CROSS JOIN` | Số rows bằng tích kích thước; scope đã được giới hạn chưa? |
| Chỉ hỏi một order có payment thành công không | `EXISTS` | Giữ grain order, không cần mang mọi payments sang |
| Tìm orders chưa có payment thành công | `NOT EXISTS` | Thiếu match khác nguồn payment chưa load đủ |

`RIGHT JOIN` giữ phía phải, có thể viết lại thành LEFT JOIN bằng cách đổi hai phía. `JOIN ... USING (key)` tiện với cùng tên key; `ON` thường rõ hơn khi composite keys/time conditions. Tránh `NATURAL JOIN` trong model quan trọng vì thêm một cột trùng tên có thể âm thầm đổi điều kiện ghép. [Ngữ nghĩa JOIN trong PostgreSQL](https://www.postgresql.org/docs/current/queries-table-expressions.html).

## 2. Cardinality là hợp đồng, không phải thuộc tính của LEFT JOIN

| Quan hệ trong scope | Output khi enrich bảng trái | Ví dụ |
| --- | --- | --- |
| 1:1 | Tối đa một match/row trái | Order → order summary đã unique |
| N:1 | Giữ grain trái nếu lookup unique | Order lines → product version đã resolve |
| 1:N | Một row trái có thể thành nhiều rows | Order → lines |
| N:M | Có thể nhân cả hai tập số đo | Lines ↔ payment transactions theo order |

Với một key có `m` rows trái và `n` rows phải, equi-JOIN tạo `m × n` matched rows. Không match ở LEFT JOIN thì mỗi row trái được giữ với cột phải NULL. Khai báo grain phía phải trước JOIN; kiểm tra uniqueness trong **đúng tenant/shop và đúng thời điểm**, không chỉ trên một sample.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Items: một row / line"] --> A["Aggregate sales: một row / order"]
    P["Payments: một row / transaction"] --> B["Aggregate thành công: một row / order"]
    O["Orders đủ điều kiện: một row / order"] --> J["LEFT JOIN hai tập đã unique"]
    A --> J
    B --> J
    J --> V["Kiểm tra row count / keys / totals / coverage"]
```

## 3. Case: sales và collected money phải roll-up riêng

**Câu hỏi:** mỗi order bán bao nhiêu, đã thu bao nhiêu? Fixture giả định orders/items/payments là snapshots đầy đủ; payment chưa tồn tại có nghĩa chưa thu, còn order không có item là lỗi cần lộ ra. Amounts cùng đơn vị tiền; chỉ cộng payments có status `success`.

```sql
WITH orders(order_id) AS (
    VALUES ('O1'), ('O2')
), items(order_id, line_id, amount) AS (
    VALUES ('O1', 'L1', 100), ('O1', 'L2', 50), ('O2', 'L3', 80)
), payments(order_id, payment_id, amount, status) AS (
    VALUES ('O1', 'P1', 100, 'success'),
           ('O1', 'P2', 50, 'success'),
           ('O2', 'P3', 80, 'failed')
), sales_by_order AS (
    SELECT order_id, SUM(amount) AS sales
    FROM items GROUP BY order_id
), collected_by_order AS (
    SELECT order_id, SUM(amount) AS collected
    FROM payments
    WHERE status = 'success'
    GROUP BY order_id
)
SELECT o.order_id, s.sales, COALESCE(p.collected, 0) AS collected
FROM orders AS o
LEFT JOIN sales_by_order AS s ON o.order_id = s.order_id
LEFT JOIN collected_by_order AS p ON o.order_id = p.order_id
ORDER BY o.order_id;
-- O1: sales 150, collected 150; O2: sales 80, collected 0.
```

Output vẫn một row/order. Tổng sales = 230, collected = 150; chênh 80 cần giải thích bằng trạng thái thu tiền, không tự gọi là lỗi doanh thu. Nếu payment source chưa complete, đổi missing thành 0 sẽ tạo kết luận sai. Với đơn thiếu toàn items, để sales NULL và flag integrity; không biến mất order bằng cách bắt đầu từ items.

`DISTINCT` sau JOIN có thể xóa hai transactions thật giống các cột đã chọn. `SUM(DISTINCT amount)` cũng xóa hai giao dịch thật cùng giá trị. Cả hai không thay aggregate facts về grain chung.

## 4. ON, WHERE, NULL và điều kiện tồn tại

Ở LEFT JOIN, điều kiện match của phía phải đặt trong `ON` nếu muốn giữ rows trái chưa đạt điều kiện. `WHERE p.status = 'success'` chạy trên rows sau JOIN và loại unmatched rows; ví dụ số liệu ở [bài 01](01_query_and_grain.md).

`NULL = NULL` không TRUE theo phép so sánh SQL thông thường. Nếu key NULL là unknown customer, việc ép mọi NULL thành cùng một sentinel để JOIN có thể tạo N:M. Xử lý unknown theo contract/model; PostgreSQL có `IS NOT DISTINCT FROM` cho null-safe comparison khi đó thật sự là ý nghĩa mong muốn. Null-safe không thay uniqueness.

**Câu hỏi:** order nào đã trả tiền, order nào chưa có payment thành công? Hai payments của O1 không được nhân order O1 thành hai rows. Ví dụ còn cho thấy bẫy `NOT IN` khi tập bên phải chứa NULL:

```sql
WITH orders(order_id) AS (
    VALUES ('O1'), ('O2'), ('O3')
), payments(order_id, status) AS (
    VALUES ('O1', 'success'), ('O1', 'success'),
           ('O2', 'failed'), (NULL, 'success')
)
SELECT 'EXISTS' AS method, COUNT(*) AS order_count
FROM orders AS o
WHERE EXISTS (
    SELECT 1 FROM payments AS p
    WHERE p.order_id = o.order_id AND p.status = 'success'
)
UNION ALL
SELECT 'NOT EXISTS', COUNT(*)
FROM orders AS o
WHERE NOT EXISTS (
    SELECT 1 FROM payments AS p
    WHERE p.order_id = o.order_id AND p.status = 'success'
)
UNION ALL
SELECT 'NOT IN with NULL', COUNT(*)
FROM orders
WHERE order_id NOT IN (
    SELECT order_id FROM payments WHERE status = 'success'
);
-- EXISTS = 1; NOT EXISTS = 2; NOT IN with NULL = 0.
```

`NOT EXISTS` giữ O2/O3 vì không có successful match. Với `NOT IN`, khi không tìm thấy key bằng nhau nhưng tập bên phải chứa NULL, predicate có thể UNKNOWN và bị WHERE loại. Orphan payment có order_id NULL vẫn là lỗi riêng; query existence không chứng minh reference integrity. [EXISTS, IN và NOT IN](https://www.postgresql.org/docs/current/functions-subquery.html).

## 5. Temporal JOIN: thuộc tính có hiệu lực lúc nào?

**Câu hỏi:** sales thuộc segment của khách tại ngày đặt hàng, hay segment hiện tại? JOIN chỉ theo customer_id vào SCD2 sẽ match nhiều versions. Ví dụ dùng chuỗi ISO `YYYY-MM-DD` để fixture chạy ở nhiều engines; production dùng date/timestamp đúng timezone và precision đã chốt.

```sql
WITH orders(order_id, customer_id, order_day) AS (
    VALUES ('O1', 'C1', '2026-10-20'),
           ('O2', 'C1', '2026-10-21'),
           ('O3', 'C2', '2026-10-21')
), customer_history(version_id, customer_id, segment, valid_from, valid_to) AS (
    VALUES ('V1', 'C1', 'retail', '2026-10-01', '2026-10-21'),
           ('V2', 'C1', 'vip', '2026-10-21', NULL)
)
SELECT o.order_id, d.segment,
       COUNT(d.version_id) OVER (PARTITION BY o.order_id) AS matched_versions
FROM orders AS o
LEFT JOIN customer_history AS d
  ON o.customer_id = d.customer_id
 AND o.order_day >= d.valid_from
 AND (o.order_day < d.valid_to OR d.valid_to IS NULL)
ORDER BY o.order_id;
-- O1/retail/1; O2/vip/1; O3/NULL/0.
```

Khoảng `[valid_from, valid_to)` làm ngày 21 chỉ thuộc V2, không đồng thời V1/V2 như điều kiện BETWEEN inclusive hai đầu. `matched_versions > 1` là overlap/identity lỗi trong scope này; `0` là gap, unknown hoặc ngoài scope cần policy. Output count giúp lộ vấn đề, không tự sửa nó.

Một late correction có thể đổi segment của giao dịch cũ. Nếu câu hỏi là “báo cáo đã biết gì vào ngày hôm đó”, cần thêm recorded-time/as-of policy; JOIN effective time trên history hiện có chưa đủ. Đọc [modeling/state](04_modeling_and_state.md) để nối lookup với SCD và raw versions.

## 6. FULL JOIN cho reconciliation: missing khác số tiền bằng 0

**Câu hỏi:** aggregate từ core có khớp mart theo cùng ngày/kênh không? Kiểm tra cả keys, amounts và completeness. Ví dụ tối giản chỉ có một currency và một kênh:

```sql
WITH core_daily(day, amount) AS (
    VALUES ('2026-10-20', 100), ('2026-10-21', 0)
), mart_daily(day, amount) AS (
    VALUES ('2026-10-20', 100), ('2026-10-22', 50)
)
SELECT COALESCE(c.day, m.day) AS day,
       c.amount AS core_amount, m.amount AS mart_amount,
       CASE WHEN c.day IS NULL THEN 'missing_core'
            WHEN m.day IS NULL THEN 'missing_mart'
            WHEN c.amount = m.amount THEN 'matched'
            ELSE 'different_amount' END AS reconciliation
FROM core_daily AS c
FULL OUTER JOIN mart_daily AS m ON c.day = m.day
ORDER BY COALESCE(c.day, m.day);
-- 20: 100/100/matched; 21: 0/NULL/missing_mart;
-- 22: NULL/50/missing_core.
```

Fixture keys/amounts đều NOT NULL trong input. Trong model thật cần xác nhận điều đó trước khi dùng key NULL làm missing indicator. Không COALESCE amounts thành 0 rồi chỉ so delta: row core = 0 nhưng mart missing là khác biệt coverage thật. FULL JOIN vẫn nhân rows nếu mỗi bên chưa unique theo reconciliation grain.

## 7. Từ query đúng đến query dùng được trong pipeline

Trước JOIN: xác định composite key, uniqueness, eligible scope, history và lượng rows dự kiến. Sau JOIN: so số rows/keys, tỷ lệ unmatched, distribution matches/key, totals theo currency/business date. So input totals cùng policy; kiểm tra anti-matches không chỉ inner-matched subset.

Sau khi chứng minh ngữ nghĩa, xem plan để hiểu hash/merge/nested-loop, scans/sorts và cardinality estimates. Chúng là chiến lược engine, không phải INNER/LEFT business semantics. Aggregate sớm chỉ khi không mất detail mà downstream cần; không giả định mọi CTE được materialize hoặc engine JOIN theo đúng thứ tự viết.

Các SELECT tự chứa ở bài này dùng cú pháp PostgreSQL; FULL OUTER JOIN cần engine hỗ trợ. Các con số expected là fixture, không phải bằng chứng một nguồn thực tế đầy đủ. Nguồn chính thức: [JOIN/table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html), [subquery expressions](https://www.postgresql.org/docs/current/functions-subquery.html), [comparison/NULL](https://www.postgresql.org/docs/current/functions-comparison.html), [conditional expressions](https://www.postgresql.org/docs/current/functions-conditional.html). Đối chiếu **27/10/2026**.

Tiếp: [03 · Window functions cho phân tích](03_windows_for_analysis.md).
