# dbt — resource system từ SQL model đến history, tests và execution

**Vận hành** · [Tra một lần chạy từ Airflow tới artifact dbt](../../../03_Orchestration_And_Deployment/01_Airflow/manual/06_airflow_dbt_release.md) · [Ca trực Stock_Prediction](../../../08_Stock_Prediction/09_Operations/README.md)

dbt tổ chức transformation resources, dependencies, tests và metadata.
Với SQL models, SQL được thực thi bởi target engine qua adapter.
Ingestion dữ liệu nghiệp vụ thuộc loader; seed là cơ chế riêng để load reference CSV nhỏ được quản lý cùng project.

## Thứ tự đọc

| Thứ tự | Tài liệu | Nắm phần gì |
| --- | --- | --- |
| 1 | [Project, source/ref và model graph](01_project_and_model_graph.md) | Source YAML → model/reference → compiled relations; graph khác execution selection |
| 2 | [Materialization, quality và history](02_materialization_quality_and_history.md) | View/table theo timeline; SQL incremental/lookback; full-group recompute, keys/deletes và publish |
| 3 | [Jinja, macros và packages](03_jinja_macros_and_packages.md) | Render SQL, macro arguments, parse/execute, dispatch và dependencies |
| 4 | [Snapshots và testing system](04_snapshots_and_testing_system.md) | SCD2/as-of, deletes, generic/singular data tests, unit tests và contracts |
| 5 | [Execution, selection và artifacts](05_execution_selection_and_artifacts.md) | Commands, explicit freshness → build → reconcile, graph selectors, state/defer và run evidence |
| 6 | [Sales ELT case](06_sales_elt_case.md) | Exact stage I/O, late refunds, idempotent recovery và serving boundary |

Nền tảng đọc trước: [SQL](../../../01_Foundation/02_SQL/manual/README.md), [Metric và grain](../../../00_Business_And_Insight/manual/01_metrics_grain_contract.md), [Modeling và serving](../../00_ELT_Flow/manual/05_model_serve_insight.md).
[Airflow](../../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md) điều phối ingestion và dbt jobs; không thay model graph bên trong dbt.

## dbt nằm ở đâu trong ELT?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Source API / DB / files"] --> L["Python hoặc connector: E + L"]
    L --> R["Raw relations trong analytical target"]
    R --> ST["Staging: source rules + types"]
    ST --> C["Core: facts + dimensions"]
    C --> M["Marts: consumer grain + metrics"]
    D["dbt definition + adapter"] -. "compile / execute / test" .-> ST
    D -.-> C
    D -.-> M
    M --> G["Quality + publish policy"] --> V["SQL / BI consumers"]
```

Staging/core/marts là các trách nhiệm tổ chức, không bắt buộc ba engines hoặc ba bản sao vật lý.
Source relations đã tồn tại trước transformation; dbt `source()` khai báo/tham chiếu chúng, không tự gọi API để load dữ liệu.

## Tra khái niệm theo hệ thống

| Muốn hiểu gì? | Đọc ở đâu | Cần nối được |
| --- | --- | --- |
| Model, source, ref, adapter, project/target | [01 · Project và graph](01_project_and_model_graph.md) | Code/resource → compiled SQL → target relation |
| View/table/ephemeral/incremental, strategy, unique key | [02 · Materialization](02_materialization_quality_and_history.md) | Grain → storage/update policy → changed scope |
| Jinja, macro, package, dispatch, variable, hook | [03 · SQL generation](03_jinja_macros_and_packages.md) | Template/context → SQL thực thi và side effects |
| Snapshot, validity interval, hard delete, SCD2 | [04 · History](04_snapshots_and_testing_system.md) | Current input + prior state → observed versions → as-of JOIN |
| Generic/singular/unit tests, contract, constraint, freshness | [04 · Testing system](04_snapshots_and_testing_system.md) | Logic/data/schema/readiness là các assertions khác nhau |
| Seed, commands, selection, state/defer, artifacts | [05 · Execution](05_execution_selection_and_artifacts.md) | Selected graph → node outcomes → inspectable evidence |
| Đặt tất cả vào một case doanh nghiệp | [06 · Sales ELT](06_sales_elt_case.md) | Focus question → grain → resources → quality/publish |

Học trọng tâm là đọc một project và giải thích mỗi resource tồn tại vì yêu cầu nào, chạy ở đâu và để lại state/evidence gì.
Semantic Layer, custom materializations và các feature theo platform là nhánh mở rộng sau khi nắm sáu chương này.

## Input/output

| Input | dbt phụ trách | Output |
| --- | --- | --- |
| Source definitions + SQL/Jinja models | Parse graph và resolve references | Dependency graph, compiled SQL |
| Adapter/target config và quyền | Gửi statements phù hợp engine/materialization | Views/tables hoặc resources theo cấu hình |
| Assertions và resource properties | Thực thi tests/docs theo command/selection | Results và artifacts theo schema/version |
| Model/source changes | Build phần graph được chọn | Candidate relations; chưa mặc định là atomic release |

## Các ranh giới cần giữ

| Thành phần | Ý nghĩa |
| --- | --- |
| `source()` | Tham chiếu một source relation đã được khai báo |
| `ref()` | Tham chiếu model/resource và tạo dependency trong graph |
| SQL/Jinja | SQL biểu đạt phép tính; Jinja render cấu hình/references/logic sinh SQL |
| Adapter | Kết nối target và hiện thực capabilities phù hợp nền tảng |
| Target engine | Thực thi SQL và giữ relations theo database semantics |
| Materialization | Chiến lược hiện thực/lưu model, không đổi grain nghiệp vụ theo ý muốn |
| Snapshot | Lịch sử states quan sát được, không tự là source changelog đầy đủ |
| Data/unit tests | Kiểm dataset hoặc model logic trên fixtures; không tự sửa dữ liệu sai |
| Publish | Quyết định serving release riêng theo architecture |

## Cách phối hợp thực tế

Loader chốt raw/input versions; dbt đọc chúng để clean/model trên target.
Airflow hoặc platform gọi invocation và thu outcome/artifacts.
Consumer chỉ đọc relations/releases được policy chấp nhận; `dbt build` thành công không tự tạo release atomic toàn graph.

Raw mutable, view materialization và concurrent consumers cần ranh giới snapshot/as-of thích hợp.
Incremental model không thay source incremental extraction; snapshot history không thay source changelog đầy đủ.

## Phạm vi phiên bản và nguồn

Đối chiếu nguồn chính thức **27/10/2026**. dbt runtime/release track, adapter và engine capabilities cần phù hợp nhau.
Bộ tài liệu tập trung SQL transformation architecture, không có installation hoặc scaffold dự án.
[Models](https://docs.getdbt.com/docs/build/models) · [ref](https://docs.getdbt.com/reference/dbt-jinja-functions/ref) · [source](https://docs.getdbt.com/reference/dbt-jinja-functions/source) · [build](https://docs.getdbt.com/reference/commands/build).
