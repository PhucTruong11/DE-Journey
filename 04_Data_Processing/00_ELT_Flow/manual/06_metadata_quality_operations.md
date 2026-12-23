# 06 · Metadata, quality và operations xuyên suốt ELT

Đầu vào: contracts, schema/models, raw input context và yêu cầu phục vụ.
Đầu ra: ownership, lineage, run/release context, quality decisions và recovery boundaries.

## Metadata mô tả gì?

Metadata là dữ liệu mô tả nghĩa, cấu trúc, nguồn gốc và quá trình xử lý dữ liệu.
Một cột timestamp không đủ thay cho toàn bộ metadata contract.

| Nhóm | Câu hỏi được trả lời | Artifact |
| --- | --- | --- |
| Business | Metric nghĩa gì, phục vụ ai, một dòng là gì? | Definition, grain, exclusions, owner, metric version |
| Technical | Schema/key/type/path/dependencies là gì? | Schema, location, key scope, format, model graph, classification |
| Operational | Run nào đọc input nào và công bố output nào? | Run/batch IDs, input/code version, counts, check status, release/as-of |

Business time, source_updated_at, extracted_at và loaded_at có nghĩa khác nhau.
Metadata cần chỉ rõ thời gian nào dùng để chọn source version và thời gian nào mô tả hệ thống biết dữ liệu.

## Catalog, lineage và orchestration

| Thành phần | Vai trò | Không thay thế |
| --- | --- | --- |
| Data catalog | Discovery, owner, glossary, classification và governance | Engine hoặc bằng chứng metric đúng |
| Lineage | Quan hệ dataset → job/model → dataset; run/version khi có | Scheduler và recovery protocol |
| Orchestration | Dependencies, scheduling, retries và execution state | Storage, SQL/Spark engine hoặc broker |
| Table catalog | Namespace và tham chiếu table metadata theo protocol | Toàn bộ business glossary/discovery của tổ chức |

[OpenLineage](https://openlineage.io/docs/) mô tả datasets, jobs và runs để trao đổi lineage metadata.
Sơ đồ dependency tĩnh khác bằng chứng một run cụ thể đã đọc input version nào.

## Metadata đi cùng data flow

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Source context"] --> R["Raw + load ledger"]
    R --> C["Clean + source-state resolution"]
    C --> M["Core + mart candidate"]
    M --> Q{"Quality decision"}
    Q -->|đạt| P["Publish approved release"]
    Q -->|lỗi| H["Hold candidate"]
    P --> U["Serving + freshness/as-of"]
    R -.-> MD["Schema + lineage + run registry"]
    C -.-> MD
    M -.-> MD
    Q -.-> MD
    P -.-> MD
    O["Airflow / control plane"] -.-> R
    O -.-> M
    O -.-> Q
```

Nét đứt là metadata/control; payload nghiệp vụ không mặc định đi xuyên qua catalog hoặc scheduler.

## Quality gates theo ranh giới

| Ranh giới | Điều kiện | Khi không đạt |
| --- | --- | --- |
| Source → raw | Source coverage, envelope/schema, counts, batch completion | Không mark complete; giữ trạng thái thiếu/lỗi |
| Raw → clean | Types/domain, key scope, duplicates, NULL, enum | Reject/quarantine hoặc fail theo policy |
| Clean → core | Grain, cardinality, reference coverage, sum conservation | Hold model/release và điều tra |
| Core → mart | Cùng filters/currency/time basis/as-of | Reconcile trước khi công bố |
| Mart → consumer | Release đầy đủ, access và freshness | Chưa đổi serving reference hoặc hiển thị trạng thái rõ |

Không mặc định mọi NULL hoặc mọi số âm đều sai; domain và contract quyết định.
Unique key có thể pass trong khi số tiền đã phình do JOIN sai.
Một tổng tình cờ khớp chưa bảo đảm mọi nhóm đều đầy đủ; coverage và totals bổ sung cho nhau.
[dbt data tests](https://docs.getdbt.com/docs/build/data-tests) hỗ trợ assertions cấu trúc và SQL business rules.

## Publish và recovery

| Concept | Quyết định kiến trúc |
| --- | --- |
| Idempotency | Cùng input/version và logic cho cùng trạng thái đích |
| Replay | Input/logic/metric version nào được giữ để tính lại |
| Backfill | Phạm vi lịch sử hoặc keys ảnh hưởng và downstream cần cập nhật |
| Late updates | Source change cũ làm mart/partition nào thay đổi |
| Atomic publication | Consumer nhìn thấy candidate hoàn chỉnh bằng cơ chế nào |
| Recovery | Làm sao hold, tìm nguyên nhân, reconcile và publish lại |

Không advance extraction state chỉ vì source read thành công nếu sink chưa hoàn tất theo protocol.
Retry đọc “latest” không có input scope cố định có thể tạo kết quả khác giữa các lần chạy.
[Airflow best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html) trình bày task boundaries và rerun semantics.

## Trạng thái run khác trạng thái release

Run success, source completeness và data freshness là ba tín hiệu riêng.
Run log ghi sau publish có thể để lại crash window giữa dữ liệu và metadata.
Thiết kế cần transaction phù hợp, publish/run ledger hoặc reconciliation để xử lý trạng thái không chắc chắn.
Release cũ vẫn đúng theo as-of cũ; không được gắn nhãn như release mới.

SLO là mục tiêu vận hành; SLA là cam kết dịch vụ với điều khoản đã thống nhất.
Freshness phải đo trên data product và nguồn cần thiết, không chỉ giờ task hoàn tất.

## Phân biệt các quality gates trong ingest → build

| Gate | Câu hỏi và evidence | Hành động khi fail |
| --- | --- | --- |
| Transport/load completion | Đủ pages/files trong extraction scope, sink commit/manifest rõ? | Resume/reconcile; không coi raw partial là ready |
| Source coverage | Đủ shops/feeds/partitions và cutoff theo contract? Có zero-change acknowledgement? | Wait/hold hoặc scope partial được gắn nhãn rõ |
| Freshness | Source/product mới theo time signal nào, ở as-of nào? | Hold/warn theo impact; điều tra nguồn trễ hay model chưa build |
| Schema/parse/domain | Cột/type/units/NULL/date parsing và enums đúng rule? | Quarantine/hold theo key/scope, sửa mapping trước model |
| Keys/state | Identity, version winner, deletes và JOIN references/cardinality đúng? | Chặn duplicate/conflict, repair state/history |
| Business reconciliation | Measures, key sets và groups khớp cùng scope/as-of? | Hold candidate; không chỉ retry cùng logic sai |
| Publication | Candidate đã check có phải version consumer sắp đọc? | Resolve race/input mutation, verify release pointer |

Quarantine là cách giữ lỗi có evidence, không phải chứng chỉ rằng tập còn lại đủ cho báo cáo. Cần biết amount/keys/population bị ảnh hưởng; invalid latest version không được biến thành “không có update” rồi âm thầm dùng state cũ. Với pipeline cho phép partial, consumer phải biết phần nào chưa đủ và thời điểm/evidence tương ứng.

Row accounting theo **đúng grain**: input deliveries có thể được phân loại thành accepted/rejected/suppressed duplicates trong một phép phân loại không giao nhau. Sau resolve state/flatten/JOIN, row counts có thể đổi có chủ đích; phải giữ mapping và kiểm grain mới, không ép một phương trình counts cho mọi stage.

Chi tiết gate order, source freshness theo dbt runtime, expected sales/refund totals và recovery ở [10 · Ingest → freshness → build → reconcile → publish](10_ingest_to_publish_case.md). Cleaning/schema migration ở [11 · Case cleaning](11_cleaning_and_schema_evolution_case.md); source state/lookback/watermark ở [09 · Incremental và late data](09_incremental_state_and_late_data.md).

## Quyền truy cập và artifacts

Raw/log/metadata đều có thể chứa thông tin nhạy cảm; quyền đọc, retention và secrets cần owner rõ.
Log ưu tiên IDs, schema và counts thay cho payload PII không cần thiết.
Khi dùng dbt, manifest và run_results gắn với version/command; không giả định mọi lệnh sinh mọi artifact.
Nguồn: [dbt artifacts](https://docs.getdbt.com/reference/artifacts/dbt-artifacts).

## Ranh giới hiểu đúng

Metadata có thể bắt đầu bằng docs và registry nhỏ; catalog không tự giải quyết source thiếu hay metric sai.
Data quality là nghĩa dữ liệu qua các ranh giới, không chỉ một lệnh cuối pipeline.
[System design và operations](../../../05_System_Design_And_Ops/manual/README.md) trình bày các lớp vận hành chung.
Tiếp: [07 · Technology map](07_technology_map.md).
