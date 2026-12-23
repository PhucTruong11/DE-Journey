# 07 · Technology map: vai trò, flow và cách phối hợp

Công nghệ được chọn theo trách nhiệm, input/output, workload và điều kiện vận hành. Đọc [cách loại phương án và tính chi phí](../../../05_System_Design_And_Ops/manual/06_selecting_a_stack.md) và [case giữ hay đổi stack LapLapTech](../../../05_System_Design_And_Ops/cases/stack_tradeoffs.md).
Danh sách dưới đây không phải yêu cầu ghép mọi công cụ vào một hệ thống.
Nguồn chính thức được đối chiếu ngày **26/10/2026**; adapter và khả năng đọc/ghi cần kiểm tra theo phiên bản triển khai.

## Nhánh warehouse, analytics và BI · bổ sung 08/12/2026

| Công nghệ | Trách nhiệm trong flow | Case / input → output |
| --- | --- | --- |
| [BigQuery](../../../02_Data_Storage/07_BigQuery/manual/README.md) | Managed analytical warehouse | Load raw → SQL/dbt models → marts; cần partition/cost và publication contract |
| [Redshift](../../../02_Data_Storage/08_Redshift/manual/README.md) | MPP warehouse trên AWS | S3 batch/COPY → staging/MERGE → marts; chọn Serverless/provisioned theo workload |
| [ClickHouse](../../../02_Data_Storage/09_ClickHouse/manual/README.md) | Columnar analytical database | Events/batches → MergeTree tables → query aggregates; hiểu versions, merges và retry semantics |
| [Databricks platform flow](../../04_Databricks/manual/01_platform_flow_and_publication.md) | Lakehouse platform + compute/governance/orchestration | Governed tables → transform/quality → released serving relations |
| [Looker](../../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/README.md) | Semantic layer và BI consumer | Released marts + LookML → generated SQL/Explore/dashboard; giữ grain và metric contract |

Đây là các lựa chọn theo workload, không phải các stage phải xếp tuần tự. Databricks đã có trong phần dưới; link này đi sâu platform flow. Nguồn đối chiếu của nhóm mới nằm trong từng manual.

## Nền tảng và input formats

| Thành phần | Vai trò | Input → output | Tài liệu |
| --- | --- | --- | --- |
| Python | Giao tiếp nguồn, validation/control và automation | HTTP/files/DB context → payload hoặc load request | [Python cho DE](../../../01_Foundation/01_Python/manual/README.md) |
| SQL | Query và modeling trên engine | Tables → typed relations, facts, aggregates | [SQL](../../../01_Foundation/02_SQL/manual/README.md) |
| PostgreSQL | Source OLTP, relational storage hoặc thành phần phù hợp khác | Transactions/queries → consistent records theo access mode | [SQL/PostgreSQL](../../../01_Foundation/02_SQL/manual/README.md) |
| HTTP/API | Giao tiếp source theo contract | Requests/cursor/pages → responses + source context | [API/Networking](../../../01_Foundation/03_API/manual/README.md) |
| JSON | Payload có cấu trúc/nested | Records/documents → parsed fields và nested relations | [Data formats](../../../02_Data_Storage/01_Data_Formats/manual/README.md) |
| CSV | Text tabular interchange | File + encoding/delimiter/schema → rows | [Data formats](../../../02_Data_Storage/01_Data_Formats/manual/README.md) |
| Parquet | Typed columnar file format | Typed columns → compressed columnar files | [Parquet overview](https://parquet.apache.org/docs/overview/) |

JSON/CSV/Parquet là representation; chúng không tự cung cấp scheduler, business model hoặc table transactions.
Python ingestion cần xử lý pages/files completeness, retry và source/load state; không chỉ gửi một request thành công.

## Stage và công nghệ thực thi

| Trách nhiệm | Công nghệ | Input → output | Ranh giới cần hiểu |
| --- | --- | --- | --- |
| Extract/load | Python hoặc dlt | DB/API/files → raw + load context | Connector state không thay metric/grain contract |
| Compute phân tích gọn | DuckDB | Tables/CSV/JSON/Parquet → SQL relations | Engine trong process, không phải scheduler |
| Tổ chức SQL transform | dbt | Sources + SQL models → target relations/tests/docs | Target engine chạy phép tính qua adapter |
| Distributed processing | Spark / Spark SQL | Files/tables/events → transformed datasets | Engine; cần storage/state/commit protocol |
| Python interface cho Spark | PySpark | Python DataFrame/SQL expressions → Spark plans/results | API của Spark, không phải engine độc lập |
| Distributed/federated SQL | Trino | Connector-accessible tables → query results / supported writes | Connector, source load, consistency và publication theo case |
| Lakehouse platform | Databricks | Sources/object storage → governed tables/workflows/serving | Platform tích hợp; Spark là một thành phần compute |
| Event distribution | Kafka | Producer events → partitioned retained log | Không tự clean/model hoặc bảo đảm sink đúng |
| Orchestration | Airflow | Schedule/dependencies → task runs và recovery control | Task gọi loader/engine; không thay compute |
| Environment | Docker | Code/dependencies/config → container runtime | Không tự tạo distributed data platform |
| Change delivery | CI/CD | Versioned changes → checked deployment | Deploy success khác source/data quality success |
| Serving | SQL/BI/API theo consumer | Approved marts → query/report/service response | Grain, access, metric version và freshness |

Nguồn: [dlt load strategy](https://dlthub.com/docs/general-usage/incremental-loading), [DuckDB design goals](https://duckdb.org/why_duckdb), [dbt models](https://docs.getdbt.com/docs/build/models).

## Cách các công nghệ phối hợp trong batch ELT

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["PostgreSQL / API JSON / CSV"] --> P["Python hoặc dlt ingestion"]
    P --> R["Raw tables / raw files + metadata"]
    R --> E["DuckDB / warehouse / Spark SQL"]
    E --> M["Staging → core → marts"]
    M --> G["Quality gate + publish"] --> C["SQL / BI consumers"]
    D["dbt: models + dependencies + tests"] -.-> E
    A["Airflow: schedule + retry + backfill"] -.-> P
    A -.-> E
    A -.-> G
    V["Git + CI/CD + Docker khi phù hợp"] -.-> P
    V -.-> D
```

1. Source contract xác định extraction scope, keys, timestamps và quyền đọc.
2. Python/dlt nhận payload và load raw theo protocol hoàn tất.
3. Engine thực thi clean/model sau raw load; dbt có thể tổ chức SQL DAG.
4. Quality decisions và publish boundary xác định output consumer được đọc.
5. Airflow điều phối runs; metadata nối input version, code version và release.

Đổi engine không được âm thầm đổi precision, timezone, JOIN semantics hoặc metric.
Một Python process transform ngoài target vẫn cần được ghi rõ, kể cả khi đọc input từ raw đã load.

## Vai trò sâu hơn: dbt, Airflow, Spark, Kafka và Databricks

| Thành phần | Cách dùng trong architecture | Case điển hình | Tài liệu chính |
| --- | --- | --- | --- |
| dbt | Models/ref/source, macro/Jinja, materializations, snapshots, data/unit tests và artifacts | Sales core/marts có history và evidence từ raw/staging | [dbt](../../01_dbt/manual/README.md) |
| Airflow | DAG/tasks điều phối loader, transformation/publish; assets/events nối workflows theo data readiness contract | Báo cáo đầu ngày hoặc raw-ready signal; recovery/backfill có scope | [Airflow](../../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md) |
| Spark | Đọc phân tán, transform bằng DataFrame/SQL, ghi qua connector phù hợp | Large file/table workloads hoặc streaming có state | [Spark](../../02_Spark/manual/README.md) |
| Trino | SQL engine qua connector catalogs, query hoặc materialize theo target support | BI/query lakehouse marts; bounded cross-source investigation | [Trino](../../05_Trino/manual/README.md) |
| Kafka | Producer ghi event key/schema; consumers đọc theo partition/offset | Nhiều consumers, buffer/replay trong retention | [Kafka](../../03_Kafka/manual/README.md) |
| Databricks | Platform cho ingestion, Spark/SQL compute, tables, workflows và governance | Lakehouse raw/clean/business tables trên object storage | [Databricks](../../04_Databricks/manual/README.md) |

Kafka là event broker/log; Spark Structured Streaming hoặc Flink mới là processor.
Kafka retention/replay không đồng nghĩa backup vĩnh viễn hay exactly-once ở external sink.
Databricks là platform; Spark là engine. Chọn platform không làm mất nhu cầu hiểu data/control planes.
Nguồn: [Spark SQL](https://spark.apache.org/docs/latest/sql-programming-guide.html), [Kafka documentation](https://kafka.apache.org/documentation/), [Databricks architecture](https://docs.databricks.com/aws/en/lakehouse/medallion).

## Warehouse và lakehouse là lựa chọn triển khai

| Kiến trúc | Thành phần | Các quyết định cần giữ rõ |
| --- | --- | --- |
| Warehouse ELT | Connector → warehouse raw → warehouse SQL/dbt → marts | Compute, permissions, cost, materializations, publication |
| Lakehouse | Object storage + table format + catalog + compatible engines | Commit/read/write compatibility, maintenance, governance |
| Databricks platform | Storage/tables + managed compute/workflows/serving | Workload placement, ownership, access, platform-specific semantics |

Raw có thể load thẳng vào warehouse; object storage trước warehouse là một lựa chọn.
Iceberg/Delta là table formats, Parquet là file format và S3 là object storage.
Table catalog khác business data catalog; engine phải hỗ trợ tổ hợp format/catalog cần dùng.
Nguồn: [Iceberg introduction](https://iceberg.apache.org/docs/latest/), [REST Catalog specification](https://iceberg.apache.org/rest-catalog-spec/), [S3 overview](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html).

## Trục nhịp xử lý và quy mô

Batch và streaming là lựa chọn theo source/consumer latency, không phải tên công nghệ thay cho ELT/ETL.
Spark có batch và Structured Streaming; Kafka có thể được consumers đọc theo nhiều nhịp.
Flink là lựa chọn processor khi yêu cầu liên tục/state/event-time phù hợp, không cần một nhánh riêng trong mọi architecture.
CDC có thể cần khi source changes/deletes phải được capture; không bắt buộc đi qua Kafka trong mọi deployment.

## Vận hành và nền tảng bổ trợ

[Docker](../../../03_Orchestration_And_Deployment/02_Docker/manual/README.md) tái tạo môi trường thực thi theo deployment needs.
[CI/CD](../../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) quản lý kiểm tra/thay đổi code và rollout.
[System design/operations](../../../05_System_Design_And_Ops/manual/README.md) bao quát reliability, security, metadata và observability.

## Ranh giới hiểu đúng

Tool mới chỉ hữu ích khi giải quyết một trách nhiệm hoặc constraint xác định.
Volume, concurrency, freshness, state và ownership quyết định khi cần engine/platform phức tạp hơn.
Architecture vẫn phải giải thích được source, raw, clean, model, metadata và serving khi bỏ tên sản phẩm khỏi sơ đồ.
PySpark là API của Spark; crawling/scraping là collection/extract trong ingestion. Đọc [crawling/source collection](../../../01_Foundation/03_API/manual/02_crawling_and_source_collection.md) và [phân biệt stages/layers/engines](02_elt_architecture_and_stage_io.md). Các bổ sung Trino/PySpark/crawling đối chiếu nguồn tại manual tương ứng ngày **08/12/2026**.
Tiếp: [08 · Case architecture reference](08_case_architectures.md).

[Chọn connector theo nguồn](../../../01_Foundation/03_API/manual/03_connector_selection.md) · [Đối chiếu công nghệ theo lỗi](../../../05_System_Design_And_Ops/manual/04_stack_decisions.md).
