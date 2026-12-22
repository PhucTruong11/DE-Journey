# ELT · từ hợp đồng nguồn đến bản dữ liệu được duyệt

**Vận hành** · [Từng bước từ nguồn đến bản công bố](12_stack_handoffs.md)

Đọc [Business và insight](../../../00_Business_And_Insight/README.md) để chọn câu hỏi và grain. Các chương 02–12 nối tiếp hai bước nghiệp vụ 00–01.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    Q[Question và grain] --> S[Nguồn dữ liệu]
    S --> E[Extract]
    E --> R[Load raw và batch metadata]
    R --> C[Clean và chuẩn hóa]
    C --> M[Model và metrics]
    M --> G{Đối soát}
    G -->|Đạt| P[Publish và phục vụ insight]
    G -->|Lỗi| H[Giữ bản đã được duyệt]
    A[Điều phối và recovery] -.-> E
    A -.-> M
    D[Metadata và lineage] -.-> R
    D -.-> P
```

[Sơ đồ chi tiết và input/output từng stage](02_elt_architecture_and_stage_io.md).

## Thứ tự đọc theo trách nhiệm

| Phần | Nội dung cần nắm |
| --- | --- |
| [00 · Focus question và insight](../../../00_Business_And_Insight/manual/00_focus_question_and_insight.md) | Decision, phạm vi, giả thuyết và nhu cầu thông tin |
| [01 · Metric, grain và contract](../../../00_Business_And_Insight/manual/01_metrics_grain_contract.md) | Ý nghĩa số liệu, một dòng là gì, JOIN và time semantics |
| [Ví dụ nghiệp vụ · ba domain](../../../00_Business_And_Insight/manual/02_business_domains.md) | So sánh bán lẻ, thuê bao, giao vận và bằng chứng cần trước khi quyết định |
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

Sau hai bài nghiệp vụ, đọc 02–06 để hiểu trách nhiệm, 07–08 để nối tech/case. Sau đó đọc sâu 09–11. Khi đang học [Python ingestion](../../../01_Foundation/01_Python/manual/README.md), đọc kèm 03/09; trước SQL modeling đọc 04/11; khi đã biết dbt/Airflow quay lại 10 để lần theo cả flow. [API contract](../../../01_Foundation/03_API/manual/01_http_to_raw_contract.md) và [format/schema drift](../../../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) giải thích source inputs cụ thể.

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
| Công cụ nạp và biến đổi | [Chọn connector](../../../01_Foundation/03_API/manual/03_connector_selection.md) và dbt theo adapter tương thích |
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
