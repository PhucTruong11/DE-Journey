# Airflow — hiểu control plane trước khi đọc DAG

**Vận hành** · [Tra một lần chạy từ Airflow tới artifact dbt](06_airflow_dbt_release.md)

Airflow điều phối workflows có dependencies, lịch, trạng thái thực thi và recovery.
Nó gọi Python ingestion, dbt, SQL hoặc Spark jobs; không thay các engine xử lý và không phải data warehouse.

## Thứ tự đọc

| Thứ tự | Tài liệu | Nắm phần gì |
| --- | --- | --- |
| 1 | [Architecture và task design](01_architecture_and_task_design.md) | DAG, scheduler, executor, workers, metadata DB, task I/O và XCom |
| 2 | [DAG, tasks và dependencies](02_dag_tasks_and_dependencies.md) | TaskFlow/Operator/Hook, task states, branching, trigger rules, TaskGroups, mapping và runtime context |
| 3 | [Scheduling và recovery](03_scheduling_and_recovery.md) | Data interval, logical date, sensors/deferral, retries, catchup, backfill và concurrency |
| 4 | [Assets và event scheduling](04_assets_and_event_scheduling.md) | Identity, inlets/outlets/events, AND/OR schedules, partition readiness và data contracts |
| 5 | [Case daily sales ELT](05_elt_case.md) | Nối DAG/task graph, asset events, raw, dbt models, quality gate và publish |

## Bản đồ các khái niệm cần nắm

| Nhóm | Khái niệm trọng tâm | Tài liệu |
| --- | --- | --- |
| Architecture | DAG processor, scheduler, executor, workers, API server, metadata DB, triggerer | [01](01_architecture_and_task_design.md) |
| Workflow | DAG/DagRun/task instance/attempt; TaskFlow, Operator, Hook, Provider | [01](01_architecture_and_task_design.md), [02](02_dag_tasks_and_dependencies.md) |
| Control flow | Dependencies, branching, skip, trigger rules, TaskGroups, dynamic mapping | [02](02_dag_tasks_and_dependencies.md) |
| Runtime inputs | Params, Variables, Connections, XCom, templating/context | [01](01_architecture_and_task_design.md), [02](02_dag_tasks_and_dependencies.md) |
| Scheduling/operations | Intervals, sensors/deferral, pools/concurrency, retry/catchup/backfill | [03](03_scheduling_and_recovery.md) |
| Data-aware workflows | Asset identity, events, inlets/outlets, schedules, partition-aware limits | [04](04_assets_and_event_scheduling.md) |
| Integration | Source → raw → dbt/Spark → gates → approved release | [05](05_elt_case.md) |

Nền tảng đọc trước: [Python cho DE](../../../01_Foundation/01_Python/manual/README.md), [SQL](../../../01_Foundation/02_SQL/manual/README.md) và [ELT stage I/O](../../../04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md).
Đọc [dbt](../../../04_Data_Processing/01_dbt/manual/README.md) để phân biệt model dependency graph với orchestration graph.

## Input → control → output

| Input | Airflow phụ trách | Output |
| --- | --- | --- |
| Workflow definition và version | Parse/serialize DAG, xác định tasks và dependencies | Workflow graph và cấu hình có phiên bản |
| Lịch, interval hoặc readiness signal | Tạo/điều phối runs theo policy | Run/task instances và trạng thái |
| Input scope, service references | Dispatch task, quản lý retry/capacity | Job IDs, batch IDs và output references |
| Task outcomes và gates | Phối hợp recovery và luồng công bố | Evidence thực thi, trạng thái hold/published |

Payload lớn nằm ở storage/target mà các task được phép truy cập.
XCom phù hợp metadata nhỏ như batch ID, URI hoặc job ID; không mặc định dùng để chuyển cả dataset.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    D["DAG + input scope"] --> A["Airflow control plane"]
    A -. "dispatch" .-> P["Python loader"]
    A -. "dispatch" .-> T["dbt / SQL / Spark job"]
    P --> R["Raw storage + load ledger"]
    R --> T
    T --> C["Candidate models"]
    A -. "kiểm tra + publish" .-> G["Quality / release gate"]
    C --> G --> V["Approved serving release"]
```

Sơ đồ tách control signals khỏi luồng dữ liệu; scheduler không cần cầm từng row.
Nếu một task tự xử lý Python trong worker, compute nằm ở worker đó; nếu task submit Spark job, compute chính nằm ở Spark.

## Các câu dễ nhầm

| Cách hiểu chưa đủ | Ranh giới đúng |
| --- | --- |
| Có DAG nghĩa là pipeline đúng | DAG chỉ mô tả công việc; contracts và checks mới xác định dữ liệu đúng |
| Task success nghĩa là data đầy đủ | Task chỉ đạt các điều kiện nó thực sự kiểm tra |
| Retry là chống duplicate | Retry có thể lặp write; task/sink cần idempotency protocol |
| Logical date là lúc task chạy | Nó là nhãn thời gian logic của run; interval và thực thi cần phân biệt |
| Backfill chỉ là chạy nhiều ngày | Còn cần đúng input scope, dependencies, capacity và publish policy |
| dbt DAG và Airflow DAG là một | dbt tổ chức transformation resources; Airflow phối hợp các hệ thống/jobs |

## Case dùng Airflow có ý nghĩa

Daily reporting có nhiều nguồn, cần đợi completeness rồi mới model/publish.
API ingestion cần theo dõi job, retry lỗi tạm thời và giữ input/load state có kiểm soát.
Historical corrections cần rerun/backfill theo phạm vi và không phá release consumer đang đọc.

Một lịch đơn giản có thể đủ với ít bước độc lập; Airflow hữu ích khi dependencies, recovery và visibility cần hệ thống điều phối.
Chọn executor và deployment sau khi biết workload/capacity, không vì số lượng công cụ trên sơ đồ.

## Điều cần thấy ở một architecture tốt

Có thể chỉ ra task nào đọc source, task nào chỉ submit job và nơi dữ liệu được ghi bền vững.
Input/output versions làm retry có nghĩa rõ; source cursor không bị đánh đồng với giờ chạy scheduler.
Quality failure và publish failure có hành vi riêng, consumer biết release/as-of còn hiệu lực.

## Phạm vi phiên bản và nguồn

Nội dung đối chiếu **27/10/2026** với tài liệu stable Airflow 3.x; các URL stable có thể cập nhật.
Bộ này giải thích architecture và semantics, không chứa hướng dẫn cài đặt hoặc một DAG scaffold.
[Architecture overview](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/overview.html) · [DAG runs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html) · [Best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html).
