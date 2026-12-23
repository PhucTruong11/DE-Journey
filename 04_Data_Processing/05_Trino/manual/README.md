# Trino · SQL query engine trong kiến trúc DE

**Vận hành** · [PySpark → Iceberg → Trino](../../02_Spark/manual/05_lakehouse_execution.md)

Trino là distributed SQL query engine, truy cập dữ liệu qua connectors và có thể query nhiều nguồn trong một câu SQL. Học sau SQL/grain và storage/table formats; đọc cạnh [Spark/PySpark](../../02_Spark/manual/README.md) để hiểu vai trò compute. Tài liệu này mô tả thiết kế tham chiếu, không phải cluster đã cài trong repo.

## 1. Input → compute → output

| Thành phần | Trách nhiệm | Cần hiểu |
| --- | --- | --- |
| Client | Gửi SQL, nhận query status/results | BI/SQL client giao tiếp với coordinator |
| Coordinator | Phân tích/lập kế hoạch và điều phối query | Query plan và khả năng nguồn/connector ảnh hưởng execution |
| Workers | Thực thi tasks, đọc input, trao đổi dữ liệu, tính kết quả | Network, scan, JOIN/memory và source latency |
| Connector | Tích hợp engine với loại data source | Mapping types, đọc/ghi và pushdown tùy connector |
| Trino catalog | Một cấu hình kết nối dùng connector | Hai catalogs có thể dùng cùng loại connector nhưng khác nguồn/quyền |
| Storage/source + table catalog khi cần | Giữ dữ liệu và metadata của bảng | Trino query dữ liệu ở đó; cluster Trino không thay durable warehouse/lake storage |

Tên relation thường có dạng `catalog.schema.table`, ví dụ `lakehouse.gold.daily_sales`. `lakehouse` là catalog name trong ví dụ, không phải tên mặc định. Trino catalog là cấu hình truy cập nguồn; Iceberg catalog quản table metadata là khái niệm khác, dù cùng dùng chữ catalog.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TB
    U["SQL / BI client"] --> C["Trino coordinator: plan + dispatch"]
    C -. "tasks / status" .-> W["Trino workers: scan / JOIN / aggregate"]
    S["Source DB qua connector"] --> W
    T["Published lakehouse tables qua connector"] --> W
    M["Table metadata/catalog khi connector cần"] -.-> W
    W --> C
    C --> R["Query results về client"]
```

Sơ đồ là đường đọc minh họa, không bắt mọi bytes từ nguồn đi qua coordinator trước workers. Tra các thuật ngữ stage/task/split/exchange tại [Trino concepts](https://trino.io/docs/current/overview/concepts.html). Đây là execution units của query, khác stage ingestion/clean/model của pipeline.

## 2. Trino đứng ở layer nào?

Thường dùng ở **query/serving/exploration**, đọc approved marts hoặc tables theo quyền. Nó cũng có thể thực hiện SQL transformations và ghi target khi connector/table format/quyền hỗ trợ. Trino không chỉ có SELECT; không suy connector này ghi được thì mọi nguồn khác đều ghi được.

| Nhu cầu | Cách dùng | Giới hạn cần giữ |
| --- | --- | --- |
| BI query lakehouse marts | SQL qua Trino trên published tables | Freshness, partition layout, concurrency và query cost |
| Điều tra nhiều hệ thống | Federated query qua nhiều catalogs | Live inputs có thể khác as-of; không tự tạo global consistent snapshot |
| Tạo dataset bằng SQL | CTAS/INSERT hoặc DML được connector hỗ trợ | Commit, retry, deletes và publication policy tùy target |
| Phân tích raw để tìm lỗi | Query input được phép đọc | Raw queryable chưa đồng nghĩa data đã clean/approved |

[Trino use cases](https://trino.io/docs/current/overview/use-cases.html) mô tả SQL analytics và federation. [Iceberg connector](https://trino.io/docs/current/connector/iceberg.html) minh họa connector có cả đọc/ghi và table operations với yêu cầu riêng; kiểm connector/version/format trước khi dùng trong deployment.

## 3. Spark, PySpark và Trino liên hệ thế nào?

| Tên | Là gì? | Cách dùng trong flow tham chiếu |
| --- | --- | --- |
| Spark | Compute engine cho workloads batch và Structured Streaming | Đọc raw, parse/clean/resolve state, build facts/marts |
| PySpark | Python API của Spark | Viết DataFrame/SQL transformations chạy qua Spark |
| Spark SQL | Thành phần SQL/structured-data của Spark | SQL và DataFrame dùng execution engine tương ứng |
| Trino | Engine SQL riêng, qua connectors | Query approved tables, federation hoặc SQL transforms theo support |

Spark và Trino có vùng giao nhau ở SQL đọc/transform tables. Có thể chọn một engine nếu đã đáp ứng workload; không bắt buộc một pipeline phải có cả hai. PySpark không phải engine thứ ba đứng sau Spark. Đọc [Spark SQL/DataFrames](https://spark.apache.org/docs/latest/sql-programming-guide.html) và [PySpark overview](https://spark.apache.org/docs/latest/api/python/index.html).

dbt là transformation project/framework, không phải một query engine cạnh tranh với hai engine trên. Nếu dùng dbt với Trino, adapter/runtime và từng materialization phải được kiểm theo deployment; manual này không khẳng định cấu hình dbt hiện có đang chạy trên Trino.

## 4. Case: raw → Spark/PySpark → published tables → Trino

Question: net sales theo ngày/kênh tại input as-of đã chốt là bao nhiêu?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Orders API / CSV exports"] --> I["Ingestion + fixed batch scope"]
    I --> R["Raw payload + manifest"]
    R --> SP["Spark: PySpark hoặc SQL clean/model"]
    SP --> C["Candidate facts / marts"]
    C --> G{"Coverage + reconciliation"}
    G --> P["Publish approved table versions"]
    P --> T["Trino SQL queries"] --> B["BI / analyst"]
    A["Airflow: orchestration"] -.-> I
    A -.-> SP
    A -.-> G
```

Ví dụ O1 có hai lines tổng150000 VND và refund20000: canonical order net130000. Hai copies của cùng refund từ overlap ingestion phải được resolve trước mart. Trino query mart approved sẽ đọc kết quả theo release/input contract; nó không tự biết hai refund rows là delivery lặp nếu query raw chưa có identity/version rule.

Giữ line/order/day grain, currency, business timezone, schema/logic versions và input-as-of xuyên các engines. Khi Spark ghi Iceberg rồi Trino đọc, cần compatible table features/catalog/access và một commit/release boundary đã xác nhận. Một table commit không tự tạo release atomic gồm mọi bảng. Chi tiết case ở [ingest → publish](../../00_ELT_Flow/manual/10_ingest_to_publish_case.md).

## 5. Federation: query được chưa có nghĩa số liệu so được

Ví dụ ghép sales mart trong lakehouse với customer segment hiện tại từ DB nguồn. JOIN chạy được nhưng câu hỏi “sales theo segment tại ngày đặt hàng” cần historical segment; current profile không đủ. Hai systems cũng có thể đang ở hai cutoffs khác nhau.

Chọn scope/time semantics trước: query current operational view, historical as-of hay release đã reconcile? Với metric cần lặp lại đúng, cân nhắc ingest/version nguồn dimension và publish cùng context thay vì mỗi lần JOIN vào source latest.

Federation vẫn phải di chuyển dữ liệu giữa nguồn và workers; không mặc định query liên nguồn luôn rẻ hoặc không ảnh hưởng source OLTP. JOIN cardinality/NULL/types/timezone phải đúng như ở [SQL JOIN](../../../01_Foundation/02_SQL/manual/02_joins_for_analysis.md).

## 6. Đọc plan và bảo vệ nguồn

| Dấu hiệu | Kiểm trước | Quyết định theo evidence |
| --- | --- | --- |
| Scan nhiều hơn dự kiến | Selected partitions/columns và predicates | Giới hạn scope, sửa layout hoặc filter nếu hợp semantics |
| Source DB tải cao | Connector query, pushdown và concurrency | Dùng replica/ingested copy hoặc giới hạn workload phù hợp |
| JOIN chậm/skew/memory cao | Grain, key distribution, data transferred | Aggregate đúng scope, chọn thiết kế query theo plan/runtime |
| BI thấy release khác nhau | Serving reference, table versions, cache/input-as-of | Xác nhận publication contract và lineage |

Pushdown chỉ xảy ra khi connector, function và query shape hỗ trợ; xem EXPLAIN để biết operation nào thực hiện ở nguồn. LIMIT trên output không tự bảo đảm JOIN/aggregate phía trước chỉ scan ít data. Nguồn: [Trino pushdown](https://trino.io/docs/current/optimizer/pushdown.html).

Đủ hiểu khi chỉ được data nằm đâu, ai thực thi query, catalog/connector nhận trách nhiệm gì, và vì sao federated result vẫn cần grain/as-of/quality contract. Đối chiếu nguồn chính thức **08/12/2026**; chưa kiểm một cluster/runtime cụ thể.
