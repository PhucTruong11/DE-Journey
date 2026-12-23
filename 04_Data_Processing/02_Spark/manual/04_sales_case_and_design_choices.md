# 04 · Case sales: giữ đúng metric khi chuyển sang Spark

Đây là ví dụ thiết kế và SQL minh họa, không phải project/lab yêu cầu triển khai. Dùng để nối Python ingestion, SQL modeling, dbt, Airflow và Spark bằng các trách nhiệm cụ thể.

## 1. Question và contract

Sales cần net sales theo ngày đặt đơn/channel tại as-of đã chốt. Finance duyệt rule: sales là line amount sau discount, trừ refund thành công gắn về đơn gốc; một currency; loại đơn hủy. Payment là measure thu tiền riêng, không cộng thêm vào sales.

| Input | Grain / key | Output cần xây |
| --- | --- | --- |
| Orders | Một đơn theo shop/order scope | Context ngày, channel, status, currency |
| Items | Một line trong đơn | Line fact với sales/refund/net |
| Refunds | Một giao dịch refund | Tổng refund thành công theo line trước JOIN |
| Payments | Một giao dịch thu | Tổng payment theo order riêng |
| Published mart | Ngày đơn × channel × currency | Sales/refunds/orders và metric/as-of version |

## 2. Flow và trách nhiệm

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    API["Orders API / source exports"] --> PY["Python: pages + raw load"]
    PY --> R["Raw files/tables + batch metadata"]
    R --> S["Spark: clean + source state"]
    S --> RF["Refund aggregate / line"]
    S --> IF["Typed items + order context"]
    RF --> LF["Line fact"]
    IF --> LF
    LF --> OF["Order totals"] --> M["Daily mart candidate"]
    M --> G{"Coverage / reconciliation"} --> P["Published release"]
    A["Airflow / platform jobs"] -.-> PY
    A -.-> S
    A -.-> G
    D["dbt nếu dùng adapter hỗ trợ target"] -. "model graph / SQL" .-> S
```

Spark thực hiện query/transform; dbt có thể tổ chức SQL models thông qua target/adapter tương thích. Không mặc định cài dbt là mọi Spark runtime đều dùng chung một adapter/behavior.

## 3. Ví dụ SQL giữ đúng grain

SQL minh họa bằng CTE/VALUES; expected result là logic đối soát, không chứng minh cluster/runtime đã triển khai:

```sql
WITH items(order_id, line_id, amount) AS (
    VALUES ('O101', 'L1', 100000), ('O101', 'L2', 50000),
           ('O102', 'L3', 80000), ('O103', 'L4', 100000)
), refunds(line_id, amount) AS (
    VALUES ('L2', 20000), ('L4', 10000)
), refund_lines AS (
    SELECT line_id, SUM(amount) AS refunded
    FROM refunds
    GROUP BY line_id
), line_fact AS (
    SELECT i.order_id, i.line_id, i.amount AS sales,
           COALESCE(r.refunded, 0) AS refunded
    FROM items AS i
    LEFT JOIN refund_lines AS r ON i.line_id = r.line_id
), order_totals AS (
    SELECT order_id, SUM(sales) AS sales, SUM(refunded) AS refunded
    FROM line_fact
    GROUP BY order_id
)
SELECT COUNT(*) AS orders, SUM(sales) AS sales,
       SUM(refunded) AS refunded,
       SUM(sales - refunded) AS net_sales
FROM order_totals;
-- Expected: 3 orders; sales 330000; refunds 30000; net 300000.
```

Tất cả lines/refunds trong ví dụ là hợp lệ và cùng currency. Production model phải áp status, currency/time policy và source versions trước khi dùng công thức này. Nếu cần payment, aggregate payments về order rồi LEFT JOIN order totals; không ghép hai facts thô.

## 4. Điều Spark bổ sung và điều vẫn phải giữ

| Quyết định | Cách dùng trong case | Bằng chứng cần đọc |
| --- | --- | --- |
| Scan/layout | Chỉ đọc batch/phạm vi đã xác nhận; select các cột cần | Input files/bytes, schema, partition pruning |
| Aggregation/JOIN | Giữ line/order grain; kiểm tra exchange và skew | Query plan, row/key coverage và totals |
| Resource | Phân bố tasks phù hợp với input/group sizes | Durations, spill, skew, executor failures |
| Write/publish | Sink hoàn tất và checks đạt trước release | Output version, run/check results |
| Late refund | Recompute affected order/ngày gốc | As-of policy, affected keys và reconciliation |

Thêm refund 5000 cho L2 thì sales vẫn 330000, tổng refunds thành 35000, net còn 295000. Nếu sales cũng tăng hoặc nhân đôi, kiểm tra JOIN/write semantics trước khi tăng cluster.

## 5. Khi chọn Spark, khi chọn engine khác?

- Chọn theo workload đo được, yêu cầu phân tán và nền tảng hiện có. Volume không phải tiêu chí duy nhất; concurrency, source layout, memory/state và latency cũng quan trọng.
- Với query nhỏ đủ trên DuckDB/warehouse, vẫn học architecture Spark nhưng chưa cần đưa nó vào flow đó.
- Với lakehouse/team đã dùng Databricks/Spark, hiểu runtime/table/governance boundary giúp thiết kế thay đổi đúng.
- Với event use case, thêm Kafka/state/checkpoint theo requirement; không biến sales batch thành streaming chỉ vì có Spark.

## Đọc bằng chứng trước khi tăng tài nguyên

Giả sử stage join có 100 task, 99 task mất 4 giây còn một task mất 160 giây. So lượng shuffle read và spill của task chậm với trung vị. Nếu một khóa chiếm phần lớn dữ liệu, tăng số partition vẫn có thể dồn cùng khóa vào một task. Kiểm xem đó là khách thật hay mã unknown do parse lỗi. Với unknown, tách ra theo policy thay vì tạo một nhóm giả khổng lồ. Với dữ liệu thật, cân nhắc gom về grain cần dùng trước khi nối, chỉ khi vẫn giữ đúng các chiều phân tích.

Sau thay đổi, đo lại trên cùng snapshot. So cả tổng VND, số line, số refund và nhóm ngày × kênh. Job nhanh hơn mà làm biến mất line không khớp vẫn phải dừng ở gate. Xem [Spark SQL performance tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html) về adaptive execution và skew join, đối chiếu 14/12/2026.

## Đủ hiểu khi

Bạn giải thích được cùng metric chạy qua các engine vẫn cần cùng grain/time/business contract, chỉ đúng chỗ Spark đọc/compute/write và phân biệt optimization với sửa tính đúng.

Liên hệ: [Python ingestion](../../../01_Foundation/01_Python/manual/README.md), [SQL modeling](../../../01_Foundation/02_SQL/manual/04_modeling_and_state.md), [dbt](../../01_dbt/manual/README.md), [Airflow](../../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md), [Databricks](../../04_Databricks/manual/README.md).

[Khi có nhiều writer, lệch tải hoặc gặp sự cố sau commit](../../../05_System_Design_And_Ops/manual/05_distributed_recovery.md).
