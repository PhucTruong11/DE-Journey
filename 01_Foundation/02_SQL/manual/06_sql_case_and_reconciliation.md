# 06 · Case sales: source grain → line → order → day

Đọc sau bài 01–05. Mục đích là thấy SQL nối các responsibilities trong một flow DE, từ input có contract tới metric có bằng chứng. Đây là ví dụ minh họa tự chứa; không cần project hoặc bảng có sẵn. [JOIN](02_joins_for_analysis.md) giải thích cách bảo toàn measures; [window](03_windows_for_analysis.md) giải thích các bước phân tích xu hướng khi mart đã đúng grain.

## 1. Question và contract trước query

**Focus question:** net sales theo ngày/kênh là bao nhiêu; refunds có được trừ đúng một lần và orders chưa có payment có được giữ theo định nghĩa đã chốt không?

| Phần | Quy tắc của ví dụ |
| --- | --- |
| Scope | Một shop, VND, orders status `completed`; source snapshot giả định đầy đủ |
| Money | Integer đồng, line amount đã sau discount, không VAT/phí ship |
| Net sales | Sales trước refund − refunds status `success` gắn về ngày đơn gốc |
| Orders | Một row/order sau roll-up; order hợp lệ chưa có payment vẫn có sales |
| Payment | Collected amount riêng; không cộng nó thêm vào sales |
| Time/as-of | Input cố định của ví dụ, dates TEXT ISO; không minh họa đầy đủ effective/recorded-time history |

Dates được giữ dạng TEXT cùng ISO format để ví dụ SELECT chạy trên PostgreSQL và SQLite. Model thật dùng types/timezone theo contract. NULL payment chỉ được coi là 0 collected ở đây vì snapshot payments được giả định đầy đủ; nguồn chưa tới khác không có giao dịch.

## 2. Bảo vệ grain ở mỗi ranh giới

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Refund transactions"] --> RL["Refund totals / line"]
    I["Items: một line"] --> LF["Line facts: sales / refund / net"]
    RL --> LF
    O["Orders: date / channel / status"] --> LF
    LF --> IO["Items roll-up / order"]
    P["Payment transactions"] --> PO["Collected / order"]
    IO --> OF["Order fact"]
    PO --> OF
    OF --> DM["Day x channel x currency"]
    DM --> Q["Reconcile + publish policy"]
```

O101 có hai items và hai payments: JOIN thô sẽ nhân items. L2 có hai refunds thành công: JOIN thô refunds vào item cũng nhân sale. Aggregate từng phía về grain cần ghép trước, rồi bảo toàn các measures.

## 3. SQL minh họa đầy đủ

```sql
WITH orders(order_id, order_date, channel, currency, status) AS (
    VALUES ('O101', '2026-10-20', 'web', 'VND', 'completed'),
           ('O102', '2026-10-20', 'web', 'VND', 'completed'),
           ('O103', '2026-10-21', 'app', 'VND', 'completed'),
           ('O104', '2026-10-21', 'web', 'VND', 'completed')
), items(order_id, line_id, amount) AS (
    VALUES ('O101', 'L1', 100000), ('O101', 'L2', 50000),
           ('O102', 'L3', 80000), ('O103', 'L4', 100000),
           ('O104', 'L5', 40000)
), payments(order_id, payment_id, amount, status) AS (
    VALUES ('O101', 'P1', 100000, 'success'),
           ('O101', 'P2', 50000, 'success'),
           ('O102', 'P3', 80000, 'success'),
           ('O103', 'P4', 100000, 'success')
), refunds(refund_id, line_id, amount, status) AS (
    VALUES ('R1', 'L2', 20000, 'success'),
           ('R2', 'L4', 10000, 'success'),
           ('R3', 'L2', 5000, 'success')
), eligible_orders AS (
    SELECT * FROM orders WHERE status = 'completed'
), refund_lines AS (
    SELECT line_id, SUM(amount) AS refund_amount
    FROM refunds WHERE status = 'success' GROUP BY line_id
), line_facts AS (
    SELECT o.order_id, o.order_date, o.channel, o.currency,
           i.line_id, i.amount AS sales,
           COALESCE(r.refund_amount, 0) AS refunds
    FROM items AS i
    JOIN eligible_orders AS o ON i.order_id = o.order_id
    LEFT JOIN refund_lines AS r ON i.line_id = r.line_id
), item_orders AS (
    SELECT order_id, order_date, channel, currency,
           SUM(sales) AS sales, SUM(refunds) AS refunds
    FROM line_facts
    GROUP BY order_id, order_date, channel, currency
), payment_orders AS (
    SELECT order_id, SUM(amount) AS collected
    FROM payments WHERE status = 'success' GROUP BY order_id
), order_facts AS (
    SELECT i.*, COALESCE(p.collected, 0) AS collected,
           i.sales - i.refunds AS net_sales
    FROM item_orders AS i
    LEFT JOIN payment_orders AS p ON i.order_id = p.order_id
), daily AS (
    SELECT order_date, channel, currency, COUNT(*) AS orders,
           SUM(sales) AS sales, SUM(refunds) AS refunds,
           SUM(net_sales) AS net_sales, SUM(collected) AS collected
    FROM order_facts GROUP BY order_date, channel, currency
), reconciliation AS (
    SELECT
        (SELECT SUM(i.amount) FROM items AS i
         JOIN eligible_orders AS o ON i.order_id = o.order_id)
        - (SELECT SUM(sales) FROM order_facts) AS source_to_order_delta,
        (SELECT SUM(net_sales) FROM order_facts)
        - (SELECT SUM(net_sales) FROM daily) AS order_to_day_delta
)
SELECT d.*, q.source_to_order_delta, q.order_to_day_delta
FROM daily AS d CROSS JOIN reconciliation AS q
ORDER BY d.order_date, d.channel;
```

Expected:

| Date | Channel | Orders | Sales | Refunds | Net sales | Collected |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-10-20 | web | 2 | 230000 | 25000 | 205000 | 230000 |
| 2026-10-21 | app | 1 | 100000 | 10000 | 90000 | 100000 |
| 2026-10-21 | web | 1 | 40000 | 0 | 40000 | 0 |
| Toàn scope | — | 4 | 370000 | 35000 | 335000 | 330000 |

Hai delta columns đều **0** ở mọi output row; row “Toàn scope” là tổng đối chiếu giải thích, không được thêm vào daily mart rồi lại cộng lần nữa. Query không đòi sales bằng collected vì contract của hai measures khác nhau.

## 4. Reconciliation không chỉ là một tổng khớp

| Boundary | Kiểm tra cần có | Nếu thiếu sẽ sai thế nào? |
| --- | --- | --- |
| Source contract | Snapshot complete, types/currency/status/time đúng | Thiếu payments có thể bị coi là collected = 0 |
| Identity | Unique/not-null order, line, payment, refund keys trong scope | Duplicate nguồn bị tính nhiều lần |
| References | Item → order; refund → line; eligibility exclusions rõ | INNER JOIN hoặc roll-up làm rơi số tiền mà không thấy |
| Refund → line | Tổng hợp một row/line; refund status đúng | Nhiều refunds nhân sale của line |
| Line → order | Sales/refunds bảo toàn; mọi order đủ điều kiện có items theo contract | Một order thiếu toàn items có thể biến mất khi khởi từ items |
| Order → day | Unique output grain, conservation và metric components | Daily counts/amounts bị lặp hoặc rates bị AVG sai |

Hai delta trong query chỉ bảo vệ một số invariants của fixture; chúng **không phát hiện mọi lỗi**. Ví dụ item và source total cùng chứa duplicate vẫn có thể cho delta = 0. Orphan refund có thể bị rơi trước model mà hai delta này không bắt. Vì vậy cần structural/reference checks và fixture expected totals cùng reconciliation.

## 5. Late changes và publication

Refund mới cho L2 làm thay line L2 → order O101 → ngày 2026-10-20/web, dù record được load ngày khác. Affected business date đi theo order attribution; không chỉ theo ingest date. Muốn tái tạo as-of trước khi nhận refund phải giữ raw/recorded-time versions, không thể suy lại từ current tables đã overwrite.

Một statement SELECT trên cùng PostgreSQL snapshot tránh việc từng CTE đọc theo các snapshots khác nhau trong chính statement đó; nếu các input tables đã load từ các thời điểm nguồn lệch nhau, statement này không sửa được inconsistency upstream. Production vẫn cần complete-input contract.

Trước serving, gate kiểm tra candidate với đúng metric/input scope rồi công bố release theo transaction/pointer mechanism phù hợp target. Không mặc định nhiều model tables được thay lần lượt là atomic với consumer; đọc [state/publish](04_modeling_and_state.md).

## Đổi domain sang SaaS để kiểm mẫu số

[Case thuê bao](../../../00_Business_And_Insight/manual/02_business_domains.md) dùng tập tài khoản đang trả phí ở hai mốc. SQL PostgreSQL dưới đây giả định đã giải quyết hiệu lực và quyền truy cập theo tenant. Bốn dòng đầu kỳ gồm hai gói của A. Chỉ nối các tập đã quy về account.

```sql
WITH opening(account_id) AS (
  VALUES ('A'), ('A'), ('B'), ('C')
), closing(account_id) AS (
  VALUES ('A'), ('C'), ('D')
), base AS (
  SELECT DISTINCT account_id FROM opening
), retained AS (
  SELECT account_id FROM base
  INTERSECT
  SELECT account_id FROM closing
)
SELECT COUNT(*) AS cohort_size,
       COUNT(r.account_id) AS kept,
       ROUND(100.0 * COUNT(r.account_id) / NULLIF(COUNT(*), 0), 1) AS pct
FROM base AS b
LEFT JOIN retained AS r USING (account_id)
```

Kết quả kỳ vọng là 3, 2, 66.7. Với nhiều tenant, đưa tenant vào cả hai tập và khóa nối. Nếu cần tỷ lệ trung bình theo vùng, cộng số kept và cohort_size của các nhóm rời nhau trước khi chia. Kiểm tra khác biệt về quy mô cohort trước khi so xu hướng.

## Điều kiện hiểu đủ

Bạn giải thích được từng CTE có grain gì, vì sao aggregate refunds/payments riêng, O104 được giữ bằng rule nào và các delta không chứng minh điều gì. Khi đổi metric sang refund theo ngày hoàn tiền, phải đổi time basis/model/mart và nguồn timestamp, không chỉ đổi tên output column.

Nguồn nền tảng: [Kimball · Multipass SQL](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/multipass-sql/), [PostgreSQL table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html). Fixture là dữ liệu giả lập để minh họa thiết kế.

[07 · Phân tích theo trình tự và tuổi cohort](07_ordered_funnel_and_cohorts.md).
