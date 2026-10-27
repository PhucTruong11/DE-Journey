# Data processing · flow và vai trò các tech

| Tech/chủ đề | Input → trách nhiệm → output | Đọc |
| --- | --- | --- |
| ELT lifecycle | Question/source → load raw, clean/model, publish → data product/insight | [Pipeline](00_ELT_Flow/manual/README.md) |
| dbt | Sources/seeds + models/macros → graph/materializations/snapshots/tests → target relations/history và artifacts | [dbt](01_dbt/manual/README.md) |
| Spark | Files/tables/streams → distributed compute → transformed datasets/sinks | [Spark](02_Spark/manual/README.md) |
| Kafka | Producer records → log/transport/replay → consumer records | [Kafka](03_Kafka/manual/README.md) |
| Databricks | Sources/workloads → platform compute/tables/governance → data products | [Databricks](04_Databricks/manual/README.md) |

Các tech không thay nhau một-một: Kafka broker không thay Spark engine; Spark không tự là Databricks platform; dbt quản lý transformation project qua target adapter; Airflow là điều phối.

Xem [case architecture](00_ELT_Flow/manual/08_case_architectures.md) và [hai flow tổng hợp](../05_System_Design_And_Ops/manual/01_reference_architectures.md) để biết cách dùng và lúc cần thêm từng tech.
