# Thứ tự đọc DE · từ câu hỏi đến kiến trúc vận hành

Đây là lộ trình chính duy nhất. Đọc theo **00 → 06**; trong mỗi mảng đi theo số chương. Tài liệu giải thích cơ chế, input/output, flow, cách dùng và case; không yêu cầu hoàn thành một kho bài tập hoặc học hết mọi API.

## 00 · Có ngữ cảnh trước khi chọn tech

1. [Focus question và insight](../04_Data_Processing/00_ELT_Flow/manual/00_focus_question_and_insight.md): ai quyết định gì, thông tin cần tìm và điều chưa biết.
2. [Metric, grain và contract](../04_Data_Processing/00_ELT_Flow/manual/01_metrics_grain_contract.md): thế nào là đúng; một row đại diện gì; keys/time/currency/scope.
3. [Architecture và stage I/O](../04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md): source → extract/load raw → clean/model → gate/publish → serving.

Mốc hiểu: giải thích được vì sao cần raw, clean/model khác nhau ở đâu và decision nào hệ thống phục vụ. Insight kết luận cần evidence; trước đó chỉ chốt question/hypothesis/insight cần tìm.

Khi chuyển sang ingestion/modeling, đọc tiếp [03 · Ingestion và raw](../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) và [04 · Clean/standardize](../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md). Đây là phần input contract mà Python/SQL/dbt sẽ cùng sử dụng.

## 01 · Python: nhận đủ dữ liệu và kiểm soát việc chạy

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Python cho ELT](../01_Foundation/01_Python/manual/01_python_for_elt.md) | Execution/types/records, missing/NULL, functions, iteration/context | Biết code chạy khi nào, data được giữ đâu và hàm nhận/trả gì |
| [02 · I/O và reliability](../01_Foundation/01_Python/manual/02_data_io_and_reliability.md) | JSON/CSV/Parquet, money/time, HTTP/pages/auth, bounded memory | Parsing và request thành công khác dữ liệu hợp lệ/đầy đủ |
| [03 · State và recovery](../01_Foundation/01_Python/manual/03_state_and_recovery.md) | Cursor/ties, raw commit/checkpoint, retry/replay, late updates/deletes | Giải thích crash giữa raw commit và state, không mất/nhân data |
| [04 · Orders ingestion case](../01_Foundation/01_Python/manual/04_ingestion_case.md) | API → raw → target SQL, metadata và failure paths | Nhìn được cả flow thay vì từng request rời |

Đọc kèm [API](../01_Foundation/03_API/manual/README.md) và [JSON/CSV/Parquet](../02_Data_Storage/01_Data_Formats/manual/README.md). OOP sâu, ML và mọi thư viện Python không thuộc phần trước của trục này.

Đi sâu theo nhu cầu: [HTTP → raw contract](../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [bytes/types/formats/schema drift](../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md), [lookback/incremental/dedup/watermark](../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 02 · SQL: làm cho dữ liệu có nghĩa và tính đúng

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Query và grain](../01_Foundation/02_SQL/manual/01_query_and_grain.md) | Logical flow, NULL, JOIN/cardinality, CTE/window, money/time | Biết phép lọc/JOIN/aggregate đổi population và grain thế nào |
| [02 · JOIN cho phân tích](../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) | Cardinality, JOIN types, NULL, EXISTS/anti-join, historical matching | Enrich/filter đúng population; không nhân sales hoặc ghép sai version |
| [03 · Window cho phân tích](../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) | Partition/order/frame, ranking, LAG/LEAD, running/moving metrics | Đúng ties, denominator và ngày thiếu trước khi diễn giải tăng trưởng |
| [04 · Modeling và state](../01_Foundation/02_SQL/manual/04_modeling_and_state.md) | Facts/dimensions/history, source versions, upsert/delete, transaction/publish | Current state khác history và cách giữ metric khi update |
| [05 · PostgreSQL architecture](../01_Foundation/02_SQL/manual/05_postgresql_architecture.md) | Read path, buffers/MVCC, indexes, plans và source extraction | Phân biệt đúng/nhanh và tác động của query lên nguồn |
| [06 · Case và reconciliation](../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md) | Items/refunds/payments → line → order → day | Chứng minh grain/totals, biết giới hạn mỗi check |

Đọc kèm [warehouse modeling](../02_Data_Storage/03_Data_Warehouse/manual/01_modeling_for_questions.md). Các ví dụ ghi rõ dialect/assumptions; không suy ra mọi engine có cùng casts, isolation hoặc transactional DDL.

Trước modeling, đọc [cleaning/schema evolution case](../04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md): input string/date/unit đổi, field/value swap, latest version lỗi và scope bị hold tác động trực tiếp tới số liệu cuối.

## 03 · dbt: quản lý transformation project

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Project và model graph](../04_Data_Processing/01_dbt/manual/01_project_and_model_graph.md) | Source YAML/ref → compiled relations, dependencies/selection, adapter/target | `source()` không ingest; `ref()` tạo dependency khác chọn ancestors để build |
| [02 · Materialization, quality, history](../04_Data_Processing/01_dbt/manual/02_materialization_quality_and_history.md) | View/table timeline, incremental lookback/keys/full-group recompute và quality/history | View thấy upstream nào; table apply input nào; incremental không thay capture changes |
| [03 · Jinja, macros và packages](../04_Data_Processing/01_dbt/manual/03_jinja_macros_and_packages.md) | Sinh SQL, tái dùng expression, context và dependencies | Macro tạo SQL khác row-level UDF; đọc được SQL sau compile |
| [04 · Snapshots và testing system](../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md) | SCD history, data/unit tests, contracts và freshness | Mỗi loại kiểm tra chứng minh gì; snapshot có giới hạn lịch sử nào |
| [05 · Execution, selection và artifacts](../04_Data_Processing/01_dbt/manual/05_execution_selection_and_artifacts.md) | Commands, graph selection, state/artifacts và run evidence | Biết resources nào được chạy, results nào cần giữ và scope nào chưa kiểm tra |
| [06 · Sales ELT case](../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md) | Raw/staging/core/marts, late refunds và serving boundary | Biết model nào phải tính lại và evidence nào cho publish |

Đọc SQL/grain trước. Học macro/Jinja để đọc và tái dùng SQL; custom materialization hoặc package framework phức tạp để khi có requirement. Chọn adapter/runtime tương thích theo deployment.

## 04 · Airflow: điều phối một flow đã hiểu

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Architecture và task design](../03_Orchestration_And_Deployment/01_Airflow/manual/01_architecture_and_task_design.md) | Components/control plane, task I/O, XCom, Connections | Scheduler không thay loader/compute; payload và metadata đi đường nào |
| [02 · DAG, tasks và dependencies](../03_Orchestration_And_Deployment/01_Airflow/manual/02_dag_tasks_and_dependencies.md) | DagRun/TaskInstance, TaskFlow/operators/sensors, branching/mapping | Định nghĩa workflow khác một lần chạy; dependencies khác payload transport |
| [03 · Scheduling và recovery](../03_Orchestration_And_Deployment/01_Airflow/manual/03_scheduling_and_recovery.md) | Logical/data intervals, readiness, retries, catchup/backfill/concurrency | Run lúc nào khác xử lý dữ liệu kỳ nào; retry không tự làm sink idempotent |
| [04 · Assets và event scheduling](../03_Orchestration_And_Deployment/01_Airflow/manual/04_assets_and_event_scheduling.md) | Asset/event, inlets/outlets, update-driven schedules và readiness | Có update khác đúng batch/partition; chọn boundary phát sự kiện phù hợp |
| [05 · ELT case](../03_Orchestration_And_Deployment/01_Airflow/manual/05_elt_case.md) | Dependencies và failure/recovery/publish cho daily sales | Task fail thì chạy lại gì, consumer còn thấy release nào |

Đọc [Docker](../03_Orchestration_And_Deployment/02_Docker/manual/README.md), [CI/CD](../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md), [Git](../01_Foundation/04_Git/manual/README.md), [runtime](../01_Foundation/05_Linux/manual/README.md) khi tới environment/deployment boundary.

## 05 · Spark: hiểu execution rồi mới scale

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Execution architecture](../04_Data_Processing/02_Spark/manual/01_execution_architecture.md) | Driver/executors, action/job/stage/task và evidence | Phân biệt control/data arrows và nơi làm việc thật |
| [02 · DataFrame/SQL/layout](../04_Data_Processing/02_Spark/manual/02_dataframe_sql_and_layout.md) | Column/UDF, schema, parse, joins, collection, partitions và write | Biết logic chạy ở đâu; tối ưu plan không thay business correctness |
| [03 · Reliability/performance/streaming](../04_Data_Processing/02_Spark/manual/03_reliability_performance_streaming.md) | Retry/commit, scan/shuffle/skew, state/watermark/checkpoint | Có lý do cho từng quyết định scale/state/recovery |
| [04 · Sales case](../04_Data_Processing/02_Spark/manual/04_sales_case_and_design_choices.md) | Cùng metric/grain qua Spark và các tech phối hợp | Engine đổi nhưng định nghĩa và evidence vẫn rõ |

Đọc SQL và flow trước; không cần cài cluster để hiểu architecture. [Kafka](../04_Data_Processing/03_Kafka/manual/README.md) và [Databricks](../04_Data_Processing/04_Databricks/manual/README.md) giải thích broker và platform khi ghép event/lakehouse architecture.

## 06 · Ghép thành system architecture

- [System concepts](../05_System_Design_And_Ops/manual/README.md): data/control plane, contracts, state, recovery, security và cost.
- [Flow và các graph phối hợp](../05_System_Design_And_Ops/manual/01_reference_architectures.md): warehouse ELT, lakehouse/events, dbt graph → Airflow workflow → engine execution và evidence.
- [Case architecture](../04_Data_Processing/00_ELT_Flow/manual/08_case_architectures.md): question → grain → stage I/O → trade-offs.
- [Metadata/quality/operations](../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md): owner, lineage, freshness, release và recovery.
- [Ingest → freshness → build → reconcile → publish](../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md): đi qua từng stage bằng case sales/refund, source/ref, materialization, gate và failure/recovery cụ thể.

Mốc hiểu: lần theo một record tới metric cuối, chỉ ra nguyên nhân có thể thiếu/nhân data tại mỗi boundary và biết metadata nào dùng để điều tra. Phân biệt evidence đã biết, hypothesis và hành động cần đo tiếp.

## Tra nhanh khi gặp một concept

| Muốn hiểu | Đọc ở đâu? |
| --- | --- |
| Ingestion khác raw; modeling nhận input gì? | [Raw và stage handoff](../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) |
| Clean string/text/date/money, source đổi kiểu hoặc swap cột thì làm gì? | [Clean rules](../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md), [schema evolution case](../04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md) |
| API pages, nested JSON, CSV headers, Parquet schema chuyển thành records ra sao? | [API → raw](../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [formats/schema](../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) |
| Lookback, incremental loading/modeling, dedup, watermark và late data liên hệ thế nào? | [State và late data](../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) |
| Freshness/build/reconcile/publish khác nhau và retry ở đâu? | [Case xuyên stages](../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) |
| Vì sao JOIN đúng key mà totals vẫn sai? | [SQL · JOIN và cardinality](../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) |
| Xếp hạng, chọn version, so kỳ trước, chạy tổng/moving average | [SQL · Window cho phân tích](../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) |
| Model/source/seed khác macro thế nào? | [dbt · Project graph](../04_Data_Processing/01_dbt/manual/01_project_and_model_graph.md), [macro/Jinja](../04_Data_Processing/01_dbt/manual/03_jinja_macros_and_packages.md) |
| Snapshot khác incremental; test khác contract/freshness? | [dbt · Snapshots và tests](../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md) |
| DAG/task/operator/sensor khác nhau thế nào? | [Airflow · DAG và tasks](../03_Orchestration_And_Deployment/01_Airflow/manual/02_dag_tasks_and_dependencies.md) |
| Chạy theo asset update có bảo đảm data đủ không? | [Airflow · Assets](../03_Orchestration_And_Deployment/01_Airflow/manual/04_assets_and_event_scheduling.md) |
| Python, SQL expression và UDF chạy ở đâu trong Spark? | [Spark · DataFrame và UDF](../04_Data_Processing/02_Spark/manual/02_dataframe_sql_and_layout.md) |
| Một task xanh nhưng metric sai thì điều tra đâu? | [Ghép graph và evidence](../05_System_Design_And_Ops/manual/01_reference_architectures.md) |

Các folders đánh số trong từng nhóm kiến thức; thứ tự đọc toàn repo là bảng 00–06 ở đây. Nguồn và ngày đối chiếu ghi ở từng bài; phần bổ sung được rà **27/10/2026**. Đây là tài liệu học kiến trúc; không khẳng định các services hoặc runtime đã triển khai cùng nhau.
