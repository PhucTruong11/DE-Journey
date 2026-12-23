# 08 · Case architecture reference

Các case dưới đây là **ví dụ thiết kế** để nối question, metric, grain, stage I/O và công nghệ.
Chúng mô tả architecture tham chiếu; không đại diện một deployment đã chạy hoặc một bộ công nghệ bắt buộc.

Đọc [ba domain và phép đối soát](../../../00_Business_And_Insight/manual/02_business_domains.md) trước khi chọn kiến trúc. Thứ tự xác định quy trình, grain, dimensions và facts dựa trên [Kimball](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/), đối chiếu 14/12/2026.

## Case A · Sales/refund trên batch ELT

| Thành phần | Thiết kế |
| --- | --- |
| Focus question | Net sales theo ngày/channel là bao nhiêu tại as-of, và refund muộn ảnh hưởng kỳ nào? |
| Decision | Sales chọn phần cần điều tra; Finance xác nhận cách tính |
| Metric | Sales của orders hợp lệ − successful refunds theo policy gắn ngày đơn; cùng currency |
| Source grain | Orders, order lines, payment transactions, refund transactions |
| Model grain | Line fact → order fact → ngày đơn × channel × currency mart |
| Concepts | Source versions, fan-out, late updates, reconciliation, publish boundary |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["PostgreSQL / API JSON / CSV"] --> E["Python hoặc dlt: E + L"]
    E --> R["Raw + batch/source context"]
    R --> C["Target compute: clean + current state"]
    C --> F["Refund / line; items và payments / order"]
    F --> M["SQL/dbt daily mart"]
    M --> G["Quality + publish"] --> V["SQL / BI"]
    A["Airflow"] -.-> E
    A -.-> M
    A -.-> G
```

| Stage | Input → output | Điểm kiến trúc |
| --- | --- | --- |
| Extract/load | Source records → raw + ledger | Không mất pages/changes; load hoàn tất trước transform |
| Clean/state | Raw versions → typed records hiện hành | Types, keys, status/currency và source ordering |
| Model | Typed facts → line/order/day relations | Tổng hợp refunds/items/payments đúng grain trước JOIN |
| Publish/serve | Candidate + checks → approved metric | Cùng scope/as-of; consumer biết version và freshness |

DuckDB phù hợp local SQL analytics; warehouse hoặc Spark SQL phù hợp theo workload và triển khai.
dbt tổ chức SQL models; Airflow điều phối. Chúng không thay source contract hay compute.
Refund đến muộn có thể làm mart ngày đơn cũ đổi; payment là measure riêng, không cộng thêm vào sales.

## Case B · Event lifecycle với Kafka và Spark

| Thành phần | Thiết kế |
| --- | --- |
| Focus question | Shipment đã tới hạn đang trễ ở carrier/tuyến/milestone nào? |
| Metric | On-time / shipments đã tới promised_at theo as-of; overdue chưa giao vẫn trong denominator |
| Source grain | Một status event, có event ID/key và source/event time |
| Model grain | Event → shipment lifecycle → promised-date × carrier × route |
| Concepts | Partition ordering, duplicate, event time, state, late arrival, promise version |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    P["OMS / carrier producers"] --> K["Kafka partitioned event log"]
    K --> I["Consumer / ingestion query"]
    I --> R["Raw append + event/offset context"]
    R --> T["Spark SQL / Structured Streaming"]
    T --> C["Canonical events + shipment current state"]
    C --> M["Due-cohort SLA mart + overdue backlog"]
    M --> V["Approved serving output"]
```

| Stage | Input → output | Điểm kiến trúc |
| --- | --- | --- |
| Broker | Producer events → retained partition log | Ordering theo partition; key và retention cần rõ |
| Raw load | Consumed events → durable raw + source positions | Sink completion và offset/checkpoint phối hợp |
| Processor | Raw events → dedup/state/milestones | Event-time rules, version ordering và late-event policy |
| Model/serve | Lifecycle → SLA/backlog | Không chỉ lọc các shipment đã giao; tách pending/overdue |

Flow trên load raw trước business transformation để thể hiện ranh giới ELT.
Nếu processor transform trực tiếp từ Kafka trước analytical destination, vị trí T đã đổi và cần mô tả riêng.
Broker không phải processing engine; checkpoint tại một phía không bảo đảm exactly-once qua mọi sink.
[Kafka](../../03_Kafka/manual/README.md) và [Spark](../../02_Spark/manual/README.md) giải thích semantics tương ứng.

## Case C · Inventory lakehouse trên Databricks

| Thành phần | Thiết kế |
| --- | --- |
| Focus question | SKU/kho nào thiếu available stock và dữ liệu cuối ngày có đủ đáng tin để điều phối? |
| Metric | Available cuối ngày; stockout days trên các ngày đủ dữ liệu |
| Source grain | Movement transactions, balance snapshots và reservation records |
| Model grain | SKU × warehouse × ngày/as-of snapshot |
| Concepts | Periodic snapshot, semi-additive balance, unit conversion, date spine, late corrections |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["WMS API / CSV / JSON / Parquet"] --> L["Ingestion + raw context"]
    L --> R["Object storage / raw tables"]
    R --> C["Databricks Spark/SQL: clean + normalize units"]
    C --> M["Daily inventory snapshot + business marts"]
    M --> G["Reconciliation + publish"] --> V["SQL serving / BI"]
    D["Table metadata + catalog + access governance"] -.-> R
    D -.-> M
    O["Workflow orchestration"] -.-> L
    O -.-> G
```

| Stage | Input → output | Điểm kiến trúc |
| --- | --- | --- |
| Load | Movements/snapshots → raw records/tables | Giữ source cutoff, units và schema version |
| Clean | Raw → typed movements/reservations | Sign/unit/time policy; không đổi missing snapshot thành zero |
| Model | Typed changes + calendar → daily balance | Opening + net movements = closing theo cùng cutoff |
| Serve | Snapshot mart → current/as-of inventory view | Không SUM balances qua ngày thành tồn hiện tại |

Databricks là platform; Spark/SQL là compute; object storage giữ dữ liệu; table format/catalog quản lý table semantics theo deployment.
Bronze/Silver/Gold là cách phân lớp, không thay grain statement của movement hoặc snapshot.
Source sửa movement lịch sử có thể làm các balance ngày sau thay đổi; recovery scope cần theo dependency đó.
[Databricks](../../04_Databricks/manual/README.md) trình bày các thành phần platform và flow dữ liệu.

## Case D · Hành vi người dùng và giới hạn suy luận

[Case xem và so sánh laptop](../../../05_System_Design_And_Ops/cases/product_funnel.md) đi từ event tới phiên-ngày, qua kiểm tra đầy đủ, rồi bàn giao cho Product. [Truy vấn theo thứ tự](../../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) chỉ ra vì sao cùng một mẫu có thể cho 4/5 hoặc 2/5 khi câu hỏi thay đổi.

## Điểm chung giữa các architecture

Question quyết định metric và grain; workload quyết định nhịp xử lý và compute.
Raw/input context cho biết dữ liệu nào đã được tiếp nhận; metadata/run context cho biết logic nào tạo output.
Quality gates và publish semantics bảo vệ consumer trước candidate thiếu hoặc sai.
Insight có bằng chứng sử dụng release đúng scope/as-of; số liệu vận hành chưa tự chứng minh nguyên nhân kinh doanh.

Đào sâu các boundary: [09 · Incremental, lookback, dedup và watermark](09_incremental_state_and_late_data.md), [10 · Case ingest đến publish](10_ingest_to_publish_case.md), [11 · Cleaning/schema evolution](11_cleaning_and_schema_evolution_case.md).
