# 03 · Window functions: so sánh, thứ hạng và xu hướng đúng grain

**Input:** rows đã clean/resolve state, output grain, metric/time/coverage contract. **Output:** các cột so sánh hoặc thứ hạng có scope và ordering rõ. Window giúp phân tích và modeling: dedup versions, top products, tăng trưởng, running/moving totals, tỷ trọng và denominator. Nó không tự sửa input JOIN bị nhân.

## 1. GROUP BY thu gọn, window tính trên những rows còn lại

| Công cụ | Grain sau tính | Câu hỏi phù hợp |
| --- | --- | --- |
| `GROUP BY channel` | Một row/channel | Tổng sales của mỗi kênh? |
| `SUM(sales) OVER ()` | Giữ mỗi row input | Tổng toàn scope để tính tỷ trọng? |
| `ROW_NUMBER() OVER (...)` | Giữ rows, gán thứ tự | Version nào được chọn theo rule? |
| CTE rồi `WHERE rn = 1` | Giữ subset đã chọn | Lấy current winner của từng key |

Window nhìn tập rows sau FROM/WHERE/GROUP BY/HAVING của query level đó. Vì vậy dùng CTE để roll-up orders thành ngày/kênh **trước** khi tính xu hướng ngày. Nếu WHERE loại các ngày cũ trước LAG/rolling, history cần cho phép tính cũng mất; tính trên đủ scope trong CTE rồi mới lọc kỳ hiển thị bên ngoài. [Window tutorial](https://www.postgresql.org/docs/current/tutorial-window.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    F["Facts: đúng grain + business time"] --> D["Daily aggregate: một row / ngày / kênh"]
    D --> C["Calendar spine + coverage policy"]
    C --> W["Window trên đủ history / đúng partition"]
    W --> S["Lọc kỳ hiển thị hoặc top N"]
    S --> M["Metric + denominator + as-of + limitations"]
```

## 2. Đọc OVER theo ba quyết định

| Phần | Nó quyết định gì? | Bẫy thường gặp |
| --- | --- | --- |
| `PARTITION BY` | Nhóm nào được tính độc lập | Quên shop/currency làm trộn scope |
| `ORDER BY` trong OVER | Thứ tự logic trong mỗi partition | Ties không có rule; không phải ORDER BY của output |
| Frame | Các rows nào quanh row hiện tại được aggregate/value function xem xét | “7 rows” bị gọi thành “7 ngày” trên calendar thiếu ngày |

`ROWS` đếm vị trí rows; `RANGE` dựa theo giá trị ordering và peers. Với ORDER BY nhưng không khai báo frame, PostgreSQL mặc định frame từ đầu partition đến current peer group. Không có ORDER BY thì default frame là toàn partition. Khai báo frame cho running/moving calculations để người đọc hiểu chủ ý. `LAG`/`LEAD` lấy row trước/sau trong partition; không bị giới hạn bởi frame theo cách aggregate windows. [Window syntax và frame](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS).

Nếu ordering có NULL, chốt `NULLS FIRST`/`NULLS LAST` theo rule của model thay vì phụ thuộc mặc định engine. PostgreSQL LAG/LEAD/FIRST_VALUE/LAST_VALUE giữ NULL trong các rows được xét; không có tùy chọn IGNORE NULLS như ở một số hệ khác. Tham số default của LAG/LEAD dùng khi không có row tương ứng, không tự thay một giá trị NULL có thật trong row đó. [Window function reference](https://www.postgresql.org/docs/current/functions-window.html).

## 3. Case frame: chạy dồn theo giao dịch hay chốt theo ngày?

Một ngày có hai transactions. Running total theo transaction cần thứ tự ổn định; tổng chốt đến hết ngày cần giữ peers cùng ngày:

```sql
WITH sales(tx_id, day, amount) AS (
    VALUES ('A', '2026-10-20', 100),
           ('B', '2026-10-20', 50),
           ('C', '2026-10-21', 80)
)
SELECT tx_id, day, amount,
       SUM(amount) OVER (
           ORDER BY day
           RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS through_day,
       SUM(amount) OVER (
           ORDER BY day, tx_id
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS through_transaction,
       LAST_VALUE(amount) OVER (
           ORDER BY day, tx_id
           ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
       ) AS final_transaction_amount
FROM sales
ORDER BY day, tx_id;
-- A: through_day 150, through_transaction 100, final 80.
-- B: through_day 150, through_transaction 150, final 80.
-- C: through_day 230, through_transaction 230, final 80.
```

`LAST_VALUE` với default frame thường trả giá trị ở cuối **frame hiện tại**, không phải cuối toàn partition. Khai báo UNBOUNDED FOLLOWING nếu muốn cuối partition; với FIRST/LAST_VALUE phải chọn ordering có ý nghĩa. Không dùng final value của tương lai làm feature “đã biết tại thời điểm giao dịch” vì có thể gây future leakage.

## 4. Ranking: đúng N rows hay giữ mọi người đồng hạng?

| Hàm | Với sales 100, 100, 80, 50 | Quyết định phân tích |
| --- | --- | --- |
| `ROW_NUMBER` | 1, 2, 3, 4 theo tie-break | Chọn đúng N rows với rule ổn định |
| `RANK` | 1, 1, 3, 4 | Hạng thi đấu có gaps |
| `DENSE_RANK` | 1, 1, 2, 3 | Chọn N mức giá trị/hạng, có thể hơn N rows |

```sql
WITH product_sales(channel, product_id, sales) AS (
    VALUES ('web', 'A', 100), ('web', 'B', 100),
           ('web', 'C', 80), ('web', 'D', 50)
), ranked AS (
    SELECT *,
           ROW_NUMBER() OVER (
               PARTITION BY channel ORDER BY sales DESC, product_id
           ) AS row_position,
           RANK() OVER (
               PARTITION BY channel ORDER BY sales DESC
           ) AS competition_rank,
           DENSE_RANK() OVER (
               PARTITION BY channel ORDER BY sales DESC
           ) AS value_rank
    FROM product_sales
)
SELECT product_id, sales, row_position, competition_rank, value_rank
FROM ranked
WHERE value_rank <= 2
ORDER BY channel, row_position;
-- A/100/1/1/1; B/100/2/1/1; C/80/3/3/2.
```

Filter `row_position <= 2` sẽ chỉ lấy A/B. `competition_rank <= 2` cũng lấy A/B trong fixture này; không lấy mức sales thứ hai vì rank nhảy đến 3. Đừng thêm product_id vào ORDER BY của DENSE_RANK nếu muốn A/B đồng hạng theo sales. PostgreSQL không dùng alias window trong WHERE của cùng query level; CTE làm bước xếp hạng rồi mới lọc.

`ROW_NUMBER` cũng dùng resolve versions theo business key/source version/arrival tie-break, như [bài 01](01_query_and_grain.md). Lọc eligibility sau chọn winner khi trạng thái mới có thể là deleted/cancelled; lọc trước có thể hồi sinh version cũ. Số thứ tự deterministic không tự chứng minh rule chọn winner đúng.

## 5. LAG/LEAD và moving metrics cần calendar/coverage

`LAG(sales)` là sales của **row trước**, chưa chắc là ngày hôm qua. Fixture sau có calendar đầy đủ cho một kênh. Nguồn đã complete từng ngày trong scope; không có sales ngày 21 có nghĩa 0. Nếu ngày 21 còn thiếu ingestion, phải giữ unknown/coverage flag và không tính như 0.

```sql
WITH calendar(day) AS (
    VALUES ('2026-10-20'), ('2026-10-21'),
           ('2026-10-22'), ('2026-10-23')
), observed(day, sales) AS (
    VALUES ('2026-10-20', 100), ('2026-10-22', 150),
           ('2026-10-23', 300)
), daily AS (
    SELECT c.day, COALESCE(o.sales, 0) AS sales
    FROM calendar AS c LEFT JOIN observed AS o ON c.day = o.day
), features AS (
    SELECT *,
           LAG(sales) OVER (ORDER BY day) AS previous_day_sales,
           LEAD(sales) OVER (ORDER BY day) AS next_day_sales,
           AVG(1.0 * sales) OVER (
               ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
           ) AS moving_average_3_days,
           COUNT(*) OVER (
               ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
           ) AS days_in_frame
    FROM daily
)
SELECT day, sales, previous_day_sales, next_day_sales,
       ROUND(moving_average_3_days, 2) AS moving_average_3_days,
       days_in_frame,
       ROUND(100.0 * (sales - previous_day_sales)
             / NULLIF(previous_day_sales, 0), 2) AS growth_pct
FROM features
ORDER BY day;
```

| Ngày | Sales | Previous | Next | Moving average | Days in frame | Growth % |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | 100 | NULL | 0 | 100.00 | 1 | NULL |
| 21 | 0 | 100 | 150 | 50.00 | 2 | -100.00 |
| 22 | 150 | 0 | 300 | 83.33 | 3 | NULL |
| 23 | 300 | 150 | NULL | 150.00 | 3 | 100.00 |

Ngày đầu có partial window: đây là average trên 1/2 ngày hiện có, chưa phải một cửa sổ đủ 3 ngày. Khi contract cần đủ kỳ, chỉ hiển thị moving metric lúc `days_in_frame = 3`; khi cần growth cho kỳ đầu hiển thị, đọc thêm ngày trước đó vào input. Growth từ 0 để NULL theo policy của fixture, không tự gọi là tăng 100% hay vô hạn.

Ở hệ thống nhiều kênh, tạo calendar × **kênh thực sự thuộc scope** và PARTITION BY channel; giữ timezone/day cutoff đúng. LEAD phù hợp nghiên cứu khoảng cách tới event tiếp theo hoặc label, nhưng mang thông tin tương lai nếu đưa vào quyết định online. Không gán default của LAG bằng 0 chỉ để loại NULL: “không có kỳ trước” khác “kỳ trước sales bằng 0”.

## 6. Tỷ trọng và conversion: mẫu số cùng scope

**Câu hỏi:** kênh nào chiếm bao nhiêu sales, conversion chung là bao nhiêu? Fixture có một row/kênh; sessions là unique sessions đủ điều kiện, paid_sessions là subset theo cùng cửa sổ attribution.

```sql
WITH channel_metrics(channel, sales, sessions, paid_sessions) AS (
    VALUES ('web', 100, 2, 1), ('app', 300, 8, 2)
)
SELECT channel,
       ROUND(100.0 * sales / NULLIF(SUM(sales) OVER (), 0), 2)
           AS sales_share_pct,
       ROUND(100.0 * paid_sessions / NULLIF(sessions, 0), 2)
           AS channel_conversion_pct,
       ROUND(100.0 * SUM(paid_sessions) OVER ()
             / NULLIF(SUM(sessions) OVER (), 0), 2)
           AS overall_conversion_pct
FROM channel_metrics
ORDER BY channel;
-- app: share 75%, channel conversion 25%, overall 30%.
-- web: share 25%, channel conversion 50%, overall 30%.
```

30% = 3 paid sessions / 10 eligible sessions; AVG(25%, 50%) = 37.5% là sai cho conversion chung. Nếu lọc chỉ web **trước** window thì share trở thành 100% của tập còn lại. Muốn hiển thị web nhưng mẫu số vẫn toàn scope, tính window trong CTE trước filter hiển thị. Output overall lặp ở từng kênh; consumer không được SUM cột này.

Các patterns gần nhau nhưng cần contract riêng:

| Pattern phân tích | Grain và rule cần thêm |
| --- | --- |
| Funnel | Chọn user/session grain; events xảy ra đúng thứ tự và cửa sổ; đếm flags một lần/entity, không COUNT mọi clicks |
| Retention D1/D7 | Cohort membership, timezone, eligible cohort đủ tuổi; chưa tới ngày D7 không được tính là churn |
| Repeat purchase / time-to-next | LAG/LEAD trên orders đã resolve, eligibility và tie-break rõ; row cuối chưa quan sát đủ có censoring |
| Rolling conversion | SUM numerators / SUM denominators trong cùng frame; không AVG daily rates với denominators lệch |

## 7. Window trong pipeline và engine

Window thường cần sắp xếp/nhóm dữ liệu; trên dữ liệu lớn có thể tốn sort, memory, disk spill hoặc shuffle ở distributed engine. Đọc plan theo partition/order và lượng rows thực tế; index không tự khiến mọi window rẻ. Nhiều windows cùng ordering có thể được engine tối ưu, nhưng không cam kết bỏ mọi sort.

Persist một mart ở grain cần dùng khi nhiều consumers lặp lại cùng logic/contract. Trong incremental model, late update ngày 20 có thể ảnh hưởng moving 3-day metrics đến ngày 22; running total còn ảnh hưởng toàn kỳ sau đó trong partition. Scope recompute phải theo phụ thuộc của phép tính, không chỉ rows mới đến.

Các SELECT tự chứa dùng PostgreSQL với types của fixture; không suy ra mọi warehouse hỗ trợ y nguyên cú pháp/frame/type behavior. Nguồn: [Window tutorial](https://www.postgresql.org/docs/current/tutorial-window.html), [window function reference](https://www.postgresql.org/docs/current/functions-window.html), [window syntax/frame](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS), [aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html), [NULLIF/conditional expressions](https://www.postgresql.org/docs/current/functions-conditional.html). Đối chiếu **27/10/2026**.

Tiếp: [04 · Modeling, current state và publish](04_modeling_and_state.md).
