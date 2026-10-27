# Spark · thứ tự học compute phân tán cho DE

Spark là compute engine để xử lý datasets bằng SQL/DataFrame và các APIs phù hợp. Học cách thực thi, schema/grain, data movement, recovery và case; không học toàn bộ RDD/MLlib/GraphX hoặc mọi tuning option.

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
