# Data processing · flow và vai trò các tech

**Vận hành** · [Từng bước từ nguồn đến bản công bố](00_ELT_Flow/manual/12_stack_handoffs.md) · [PySpark → Iceberg → Trino](02_Spark/manual/05_lakehouse_execution.md) · [Kafka → Flink và kết quả đến muộn](06_Flink/manual/01_trade_window_recovery.md)

| Tech/chủ đề | Input → trách nhiệm → output | Đọc |
| --- | --- | --- |
| ELT lifecycle | Question/source → load raw, clean/model, publish → data product/insight | [Pipeline](00_ELT_Flow/manual/README.md) |
| dbt | Sources/seeds + models/macros → graph/materializations/snapshots/tests → target relations/history và artifacts | [dbt](01_dbt/manual/README.md) |
| Spark | Files/tables/streams → distributed compute → transformed datasets/sinks | [Spark](02_Spark/manual/README.md) |
| PySpark | Python DataFrame/SQL APIs → Spark execution → datasets/results | [Spark/PySpark](02_Spark/manual/README.md) |
| Trino | SQL + connector catalogs → distributed queries/transforms → results hoặc supported target writes | [Trino](05_Trino/manual/README.md) |
| Kafka | Producer records → log/transport/replay → consumer records | [Kafka](03_Kafka/manual/README.md) |
| Databricks | Sources/workloads → platform compute/tables/governance → data products | [Databricks](04_Databricks/manual/README.md) |
| Flink | Events + time/key/state contract → stateful processing/checkpoint → sink results | [Flink](06_Flink/manual/README.md) |
| Feast | Defined features + historical data → offline retrieval / online materialization → model inputs | [Feast](07_Feast/manual/README.md) |

Các tech không thay nhau một-một: Kafka broker không thay Spark engine; Spark không tự là Databricks platform; dbt quản lý transformation project qua target adapter; Airflow là điều phối.

Xem [case architecture](00_ELT_Flow/manual/08_case_architectures.md) và [hai flow tổng hợp](../05_System_Design_And_Ops/manual/01_reference_architectures.md) để biết cách dùng và lúc cần thêm từng tech.

Nhánh stream đọc **raw/state + event time → Kafka → Flink**; nhánh ML serving đọc **modeling/history → point-in-time/availability → Feast**. Feast không phải bước bắt buộc sau Flink. Các nhánh dùng [Iceberg/Lakekeeper](../02_Data_Storage/README.md) khi cần open lake tables; [quality/lineage/observability](../05_System_Design_And_Ops/README.md) đi xuyên các stage. Bổ sung Flink/Feast **08/12/2026**, nguồn chính thức theo manual; repo không triển khai các engines/services đó.

**Đọc xuyên các lớp.** [Hợp đồng chỉ số](../00_Business_And_Insight/manual/01_metrics_grain_contract.md) → [case ELT](00_ELT_Flow/manual/10_ingest_to_publish_case.md) → [kiểm định bằng tập khóa](../05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [trình bày kết quả](../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md).
