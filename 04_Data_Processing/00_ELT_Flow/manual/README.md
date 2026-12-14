# Học DE từ insight đến ELT

Bộ tài liệu đi từ **vì sao cần dữ liệu** đến **dữ liệu đi qua đâu và được xử lý bằng gì**.
Trọng tâm là kiến trúc, concept, input/output và failure boundaries của hệ thống DE.

![Tổng quan ELT và các lớp xuyên suốt](assets/elt_architecture.svg)

## Thứ tự đọc theo trách nhiệm

| Phần | Nội dung cần nắm |
| --- | --- |
| [00 · Focus question và insight](00_focus_question_and_insight.md) | Decision, phạm vi, giả thuyết và nhu cầu thông tin |
| [01 · Metric, grain và contract](01_metrics_grain_contract.md) | Ý nghĩa số liệu, một dòng là gì, JOIN và time semantics |
| [Ba tình huống kinh doanh](12_business_domains.md) | So sánh bán lẻ, thuê bao, giao vận và bằng chứng cần trước khi quyết định |
| [02 · Architecture và stage I/O](02_elt_architecture_and_stage_io.md) | Source, E/L/T, publish, serving và control plane |
| [03 · Extract, Load và raw](03_extract_load_raw.md) | Phạm vi đọc, raw fidelity, state, load boundary và replay |
| [04 · Clean và standardize](04_clean_standardize.md) | Parse, normalize, dedup, current state và error policy |
| [05 · Modeling, serving và insight](05_model_serve_insight.md) | Facts/dimensions, marts, metric semantics và consumer contract |
| [06 · Metadata, quality và operations](06_metadata_quality_operations.md) | Ownership, lineage, quality gates, freshness và recovery |
| [07 · Technology map](07_technology_map.md) | Vai trò công nghệ, lựa chọn cốt lõi và phần mở rộng |
| [08 · Case architecture reference](08_case_architectures.md) | Question → grain → stage I/O trong các hệ thống tiêu biểu |
| [09 · Incremental, state và late data](09_incremental_state_and_late_data.md) | Lookback, cursor/watermark, dedup, idempotency và affected-scope recompute |
| [10 · Ingest → freshness → build → reconcile → publish](10_ingest_to_publish_case.md) | Case xuyên stages, raw/clean/model contracts, expected totals và recovery |
| [11 · Cleaning và schema evolution case](11_cleaning_and_schema_evolution_case.md) | String/text/date/money, type/column swaps, quarantine, migration và replay |

[Roadmap tổng](../../../DE_Hub/README.md) tổ chức các mảng kiến thức.
Các tài liệu trong thư mục này giải thích nội dung kiến trúc, không yêu cầu triển khai một stack cố định.

Lần đầu đọc 00–06 để hiểu trách nhiệm, 07–08 để nối tech/case. Sau đó đọc sâu 09–11. Khi đang học [Python ingestion](../../../01_Foundation/01_Python/manual/README.md), đọc kèm 03/09; trước SQL modeling đọc 04/11; khi đã biết dbt/Airflow quay lại 10 để lần theo cả flow. [API contract](../../../01_Foundation/03_API/manual/01_http_to_raw_contract.md) và [format/schema drift](../../../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) giải thích source inputs cụ thể.

## Luồng suy nghĩ

Business context xác định đối tượng, sự kiện và lựa chọn của stakeholder.
Focus question xác định thông tin cần có trước khi thiết kế hệ thống.
Metric và grain chốt ý nghĩa; source contract xác định nguồn có đáp ứng hay không.
Architecture sau đó phân công trách nhiệm cho từng thành phần.

```mermaid
---
config:
  look: classic
---
flowchart LR
    B["Business context"] --> Q["Focus question"]
    Q --> C["Metric + grain + source contract"]
    C --> A["Architecture + stage I/O"]
    A --> P["Published data product"]
    P --> I["Evidence + insight"]
    I --> D["Decision + câu hỏi tiếp"]
```

Insight trước thiết kế là **điều muốn tìm hiểu**, chưa phải kết luận đã biết.
Insight có bằng chứng cần dữ liệu đã kiểm chứng, phạm vi suy luận và liên hệ với quyết định.
DE bảo đảm dữ liệu phục vụ đúng câu hỏi; không tự suy ra nguyên nhân từ một metric biến động.

## Luồng dữ liệu ELT

```mermaid
---
config:
  look: classic
---
flowchart LR
    S["Source DB / API / files"] --> E["Extract"]
    E --> L["Load raw vào nền tảng phân tích"]
    L --> C["Transform: clean + standardize"]
    C --> M["Transform: model + metrics"]
    M --> G{"Quality gate"}
    G -->|đạt| P["Publish"] --> V["Serving"]
    G -->|lỗi| H["Hold candidate"]
    O["Control plane"] -.-> E
    O -.-> G
    MD["Metadata + security + ownership"] -.-> L
    MD -.-> P
```

Raw → staging → core → marts là các trách nhiệm logic.
Chúng có thể nằm trên cùng engine hoặc phân bố trên nhiều thành phần khi workload yêu cầu.
Quality checks nằm tại nhiều ranh giới; publish chỉ là quyết định cuối về release.
Metadata và quyền truy cập xuyên suốt, không phải stage bổ sung sau modeling.

## Phạm vi ELT

ELT/ETL chỉ vị trí transform so với đích phân tích.
Batch/streaming chỉ nhịp xử lý và yêu cầu về state/time; hai trục độc lập.
Tài liệu ưu tiên ELT cho hệ thống phân tích nhưng giữ các ngoại lệ pre-load theo source/privacy contract.
[dbt models](https://docs.getdbt.com/docs/build/models) thuộc transform; loader và storage vẫn có vai trò riêng.

## Cách tổ chức công nghệ

| Trách nhiệm | Thành phần cốt lõi |
| --- | --- |
| Lập trình và giao tiếp nguồn | Python, SQL, API/HTTP |
| Nguồn giao dịch và quan hệ | PostgreSQL |
| Compute phân tích gọn | DuckDB hoặc engine SQL phù hợp |
| EL và transform framework | dlt; dbt theo adapter tương thích |
| Điều phối và triển khai | Airflow; Docker; CI/CD |
| Lưu trữ | Raw tables hoặc files; JSON/CSV/Parquet; object storage khi cần |
| Mở rộng | Warehouse/lakehouse theo volume, concurrency và governance |

Các tên công nghệ là lựa chọn theo vai trò, không phải danh sách bắt buộc phải dùng cùng lúc.
Nguồn chính thức ở bài 07 được đối chiếu ngày **26/10/2026**.

## Tài liệu công nghệ theo vai trò

[dbt](../../01_dbt/manual/README.md) · [Airflow](../../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md) · [Spark](../../02_Spark/manual/README.md) · [Kafka](../../03_Kafka/manual/README.md) · [Databricks](../../04_Databricks/manual/README.md).

Các manual này giải thích input/output, system flow, cách sử dụng trong kiến trúc và case tiêu biểu.
SQL modeling, Python ingestion và API/JSON/CSV/Parquet là nền tảng để hiểu các stack đó.

[Trino](../../05_Trino/manual/README.md) bổ sung SQL query/federation và case đọc published lakehouse tables. [Spark/PySpark](../../02_Spark/manual/README.md) phân biệt engine với Python API; [crawling/source collection](../../../01_Foundation/03_API/manual/02_crawling_and_source_collection.md) đặt crawl/scrape vào ingestion. Bảng [stage/layer/compute](02_elt_architecture_and_stage_io.md) nối các khái niệm này.

## Ranh giới hiểu đúng

Input/output phải chỉ ra dataset, grain, key, thời gian và phiên bản cần thiết.
Một run thành công chưa bảo đảm source đủ, metric đúng hoặc release còn mới.
Thay engine có thể đổi type, transaction và adapter semantics; contract không được âm thầm đổi theo.
Đọc thêm [System design và operations](../../../05_System_Design_And_Ops/manual/README.md) cho các lớp vận hành chung.
