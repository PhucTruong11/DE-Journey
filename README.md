# DE Journey · học kiến trúc theo thứ tự

Mục tiêu: hiểu **dữ liệu phục vụ câu hỏi nào, đi qua stage nào, mỗi tech nhận/trả gì và hệ thống làm gì khi lỗi**. Python, SQL, dbt, Airflow và Spark là trục học chính; mỗi mảng có các chương đánh số và một case xuyên suốt.

## Thứ tự đọc chính

| Bước | Nội dung | Điểm bắt đầu |
| --- | --- | --- |
| 00 | Business/focus question → metric/grain → flow ELT | [Bản đồ flow](04_Data_Processing/00_ELT_Flow/manual/README.md) |
| 01 | Python ingestion, API, JSON/CSV/Parquet, state và recovery | [Python · 01 → 04](01_Foundation/01_Python/manual/README.md) |
| 02 | SQL query/grain → JOIN → window/analysis → modeling/state → PostgreSQL → reconciliation | [SQL · 01 → 06](01_Foundation/02_SQL/manual/README.md) |
| 03 | dbt model graph → materialization → macro/Jinja → snapshots/tests → execution → case | [dbt · 01 → 06](04_Data_Processing/01_dbt/manual/README.md) |
| 04 | Airflow architecture → DAG/tasks → scheduling/recovery → assets → ELT case | [Airflow · 01 → 05](03_Orchestration_And_Deployment/01_Airflow/manual/README.md) |
| 05 | Spark execution → DataFrame/SQL/layout → reliability/streaming → case | [Spark · 01 → 04](04_Data_Processing/02_Spark/manual/README.md) |
| 06 | Ghép kiến trúc, metadata, quality, publish và serving | [System architecture](05_System_Design_And_Ops/manual/README.md) |

[Hướng dẫn đọc từng chương](DE_Hub/README.md) liên kết đầy đủ các bước và điều kiện cần hiểu. Bắt đầu bằng question/flow để có ngữ cảnh; sau đó đi theo năm mảng cốt lõi ở trên.

## Luồng đầu vào tới modeling

| Cần hiểu | Tài liệu |
| --- | --- |
| Ingestion là quá trình; raw giữ dữ liệu gì và bàn giao gì? | [Raw và ingestion](04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) |
| Clean string/text/date/money, NULL, type/schema/value swaps | [Clean rules](04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md) · [case schema evolution](04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md) |
| HTTP/API, nested JSON, CSV và Parquet | [API contract](01_Foundation/03_API/manual/01_http_to_raw_contract.md) · [formats và schema drift](02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) |
| Lookback, incremental loading/modeling, dedup, watermark, idempotency, late data | [State và affected-scope recovery](04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) |
| source/ref, view/table và ingest → freshness → build → reconcile → publish | [Case xuyên stages](04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) |

Mỗi phần nối concept với stage, input/output, failure policy và case có giới hạn rõ. Tài liệu clean/schema evolution giải thích cả lỗi parse lẫn thay đổi giữ nguyên type nhưng đổi nghĩa.

## Các trách nhiệm ghép thành hệ thống

```mermaid
flowchart LR
    Q["Question + metric/grain"] --> P["Python: ingest + load raw"]
    P --> R["Raw / source context"]
    R --> S["SQL: clean + model"]
    D["dbt: model graph + tests"] -. "tổ chức SQL theo target" .-> S
    S --> G{"Quality + publish"} --> V["Serve / insight"]
    A["Airflow: run / dependencies / recovery"] -.-> P
    A -.-> D
    A -.-> G
    SP["Spark: engine theo workload"] -. "có thể thực thi transforms" .-> S
```

Sơ đồ phân công trách nhiệm; không yêu cầu cài mọi công nghệ cùng lúc. Case sales/refund nối các phần, có giải thích expected results, failure boundaries và trade-offs. Snippet chỉ minh họa cơ chế, không tổ chức thành bài tập hoặc project code.

## Cấu trúc đã sắp xếp

```text
DE_Hub/README.md                    # Một lộ trình đọc duy nhất
01_Foundation/
  01_Python/                       # Bốn chương ingestion và reliability
  02_SQL/                          # JOIN, window/analysis, model, engine, case
  03_API/                          # HTTP/source contract
  04_Git/                          # Version và review thay đổi
  05_Linux/                        # Runtime và tài nguyên
02_Data_Storage/
  01_Data_Formats/                  # JSON, CSV, Parquet
  02_Data_Lake/                     # Raw/object storage
  03_Data_Warehouse/                # Facts, dimensions, marts
  04_Data_Lakehouse/                # Table format, catalog, commit
03_Orchestration_And_Deployment/
  01_Airflow/                      # DAG/tasks, assets, scheduling, recovery
  02_Docker/
  03_CI_CD/
04_Data_Processing/
  00_ELT_Flow/                     # Context, stage input/output, metadata
  01_dbt/                          # Models, macros, snapshots, tests, runtime
  02_Spark/                        # Bốn chương compute phân tán
  03_Kafka/                        # Event log/transport/replay
  04_Databricks/                   # Platform và governance
05_System_Design_And_Ops/           # Ghép flow và đánh giá trade-offs
```

Mỗi topic giữ `manual/` cho tài liệu. Các lớp thư mục `elt/`, `roadmap/`, thư mục project rỗng và bản Git cũ đã được đưa ra khỏi cây học.

Chỉ mục nhóm: [Foundation](01_Foundation/README.md) · [Storage](02_Data_Storage/README.md) · [Orchestration/deployment](03_Orchestration_And_Deployment/README.md) · [Processing](04_Data_Processing/README.md) · [System design/ops](05_System_Design_And_Ops/README.md).

## Tài liệu bổ trợ theo lúc cần

[API](01_Foundation/03_API/manual/README.md) và [formats](02_Data_Storage/01_Data_Formats/manual/README.md) đọc cùng Python. [Warehouse modeling](02_Data_Storage/03_Data_Warehouse/manual/README.md) đọc cùng SQL. [Docker](03_Orchestration_And_Deployment/02_Docker/manual/README.md) và [CI/CD](03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) hỗ trợ phần runtime/release. [Kafka](04_Data_Processing/03_Kafka/manual/README.md) và [Databricks](04_Data_Processing/04_Databricks/manual/README.md) nối vào phần Spark và kiến trúc khi case cần.

ELT là flow phân tích chính; batch/stream là trục riêng. Metadata, ownership, security và quality đi cùng từ đầu. Nguồn official và ngày đối chiếu được ghi trong từng bài; các chương bổ sung được rà ngày **27/10/2026**. Pin runtime/adapter versions tương thích khi triển khai.

[SVG tổng quan](04_Data_Processing/00_ELT_Flow/manual/assets/elt_architecture.svg) dùng khi trình đọc không render Mermaid.
