# Spark · thứ tự học compute phân tán cho DE

**Vận hành** · [PySpark → Iceberg → Trino](05_lakehouse_execution.md)

Spark là compute engine để xử lý datasets bằng SQL/DataFrame và các APIs phù hợp. Học cách thực thi, schema/grain, data movement, recovery và case; không học toàn bộ RDD/MLlib/GraphX hoặc mọi tuning option.

## Spark, Spark SQL và PySpark

| Tên | Vai trò | Học ở đâu? |
| --- | --- | --- |
| Apache Spark | Engine thực thi workloads trên tài nguyên được cấp | [01 · Execution](01_execution_architecture.md) |
| Spark SQL | Thành phần cho SQL và structured data | [02 · DataFrame/SQL](02_dataframe_sql_and_layout.md) |
| PySpark | Python API của Spark, có DataFrame/SQL và APIs theo workload | Các snippets Python trong 01/02; PySpark không phải một engine riêng |

PySpark DataFrame expressions mô tả computation để Spark thực thi; Python UDF có boundary Python riêng như chương02. Spark Connect có client/server tách biệt nên không mặc định Python client nằm cùng process với driver. Nguồn: [PySpark overview](https://spark.apache.org/docs/latest/api/python/index.html), [Spark Connect](https://spark.apache.org/docs/latest/spark-connect-overview.html), đối chiếu **08/12/2026**.

[Trino](../../05_Trino/manual/README.md) là SQL engine riêng có thể query tables qua connectors; đọc cùng để biết lúc nào hai engines phối hợp hoặc chỉ cần một engine phù hợp.

## Đọc 01 → 04

| Thứ tự | Bài | Hiểu xong phải giải thích được |
| --- | --- | --- |
| 01 | [Execution architecture](01_execution_architecture.md) | Driver/executors, data/control arrows, action/job/stage/task và nơi đọc runtime evidence |
| 02 | [DataFrame/SQL và data layout](02_dataframe_sql_and_layout.md) | Column/UDF, schema/parse, JOIN/window, local collection, file/compute partitions và write boundary |
| 03 | [Reliability, performance, streaming](03_reliability_performance_streaming.md) | Retry/commit, scan/shuffle/skew, state/watermark/checkpoint và guarantee scope |
| 04 | [Sales case và design choices](04_sales_case_and_design_choices.md) | Cùng metric/grain qua Spark, vai trò Python/SQL/dbt/Airflow và late refund |

**Đọc trước:** [SQL](../../../01_Foundation/02_SQL/manual/README.md) và [flow ELT](../../00_ELT_Flow/manual/README.md). Biết grain/JOIN trước khi tối ưu distributed JOIN.

## Spark trong hệ thống

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Raw files / tables"] --> E["Spark executors đọc / transform / ghi"]
    D["Driver lập kế hoạch"] -. "tasks / control" .-> E
    E --> T["Candidate datasets / table commits"]
    T --> G{"Quality / publish"} --> S["Serving"]
    O["Airflow hoặc platform jobs"] -.-> D
```

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Bounded raw/table versions hoặc stream sources theo contract | Schema-aware transforms, distributed execution, read/write qua supported connector | Typed relations, facts/marts hoặc sink updates cùng execution evidence |

PySpark DataFrame không phải pandas DataFrame cục bộ. Spark không thay Kafka broker, object storage, dbt model project hoặc toàn bộ Databricks platform.

Đọc tiếp sau phần cốt lõi: [Kafka](../../03_Kafka/manual/README.md), [Databricks](../../04_Databricks/manual/README.md). Nguồn official theo từng bài được đối chiếu **26/10/2026**. Ví dụ minh họa không có yêu cầu cài cluster hoặc project code đi kèm.
