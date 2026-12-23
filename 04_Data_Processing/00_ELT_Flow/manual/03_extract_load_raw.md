# 03 · Extract → Load: lấy dữ liệu và giữ raw có truy vết

Đầu vào: source contract, quyền đọc, phạm vi extract và destination contract.
Đầu ra: raw batch hoặc stream records đã ghi theo protocol, kèm source context và state cần thiết.

## Ingestion và raw khác loại khái niệm

**Ingestion là quá trình** đưa dữ liệu từ nguồn vào nơi hệ thống phân tích có thể dùng: kết nối/auth, chọn scope, extract, vận chuyển, load, xác nhận completion và ghi state. **Raw là lớp dữ liệu/artifact** mà quá trình đó tạo ra và giữ lại. Một ingestion run thất bại có thể để lại raw files dở; chỉ dữ liệu đã commit theo contract mới là input sẵn sàng.

| Thành phần | Là gì? | Ví dụ orders API |
| --- | --- | --- |
| Source | Hệ thống gốc có contract và lifecycle riêng | API trả orders cùng các item trong JSON |
| Landing | Vùng tiếp nhận tạm nếu architecture cần | Files chưa đủ pages, chưa có complete manifest |
| Ingestion | Quá trình E/L và kiểm soát việc nhận | Lấy pages theo scope, ghi batch, confirm sink rồi commit checkpoint |
| Raw | Input được giữ với fidelity đã thỏa thuận | Payload/source rows + batch/schema/version/coverage metadata |
| Clean/staging | Representation đã parse/validate/resolve source state | Order IDs là string, amount đúng unit, timestamps có policy |
| Model/core/mart | Quan hệ phục vụ question và metric | Line fact → order fact → net sales theo ngày/kênh |

Landing là lựa chọn triển khai, không bắt buộc thêm một bản sao vào mọi flow. Raw có thể nằm ngay trong warehouse. `raw`, `bronze` hoặc `staging` là tên convention; phải đọc contract thực tế để biết có gì đã bị đổi.

### Raw đưa gì cho modeling phía sau?

Modeling thường đọc **clean relations được dẫn xuất từ raw**, không đọc mọi payload text trực tiếp. Raw giúp sửa parser/logic rồi replay khi dữ liệu nhận vào vẫn còn. Nếu raw chỉ giữ latest snapshot đã overwrite và nguồn không giữ history, không thể tái tạo đầy đủ trạng thái cũ chỉ nhờ tên schema `raw`.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Source contract + scope"] --> I["Ingestion: extract + load + completion"]
    I --> R["Raw payload/source rows + committed manifest"]
    R --> P["Parse / normalize / validate"]
    P --> A["Accepted typed records + source state"]
    P --> Q["Quarantine / hold + reasons"]
    A --> M["Model: grain / JOIN / metrics"]
    R -. "input lineage" .-> M
```

Một HTTP 200, một file tồn tại và một raw batch committed là ba mức bằng chứng khác nhau. Raw committed chứng minh điều gì **đã nhận**, không tự chứng minh nguồn đã cung cấp đầy đủ mọi dữ liệu cần có.

## Extract và load có trách nhiệm riêng

Extract quyết định lấy phần nào của nguồn và biết mình đã đọc đến đâu.
Load quyết định dữ liệu được ghi vào đích theo cách nào và khi nào được downstream sử dụng.
Cùng một extraction strategy có thể kết hợp với nhiều write dispositions.

| Trục quyết định | Lựa chọn | Điều phải bảo vệ |
| --- | --- | --- |
| Extraction | Full snapshot, cursor polling, file arrival, source changelog | Coverage, pagination, version ordering |
| Raw write | Append batch, immutable files, replace snapshot có version | Input identity, retry và khả năng replay |
| Apply current state | Replace, upsert, apply delete/tombstone | Latest state đúng source semantics |
| Visibility | Transaction, manifest, complete marker, release pointer | Không đọc batch hoặc tập files đang ghi dở |

Full snapshot có thể phù hợp khi nguồn nhỏ hoặc chưa có change signal đáng tin.
Incremental cần xử lý ties, overlap/dedup, late updates, deletes và commit state.
Order_date không tự bắt được sửa đơn cũ; giờ chạy scheduler không phải source cursor.
[dlt incremental loading](https://dlthub.com/docs/general-usage/incremental-loading) mô tả các lựa chọn state/write disposition.

## Các dạng input thường gặp

| Nguồn | Cách nhận | Context cần giữ | Rủi ro |
| --- | --- | --- | --- |
| API JSON | Requests có auth, pages hoặc cursor | Endpoint/version, page/cursor, timestamps, response status | Rate limit, thiếu pages, retry hoặc token expiry |
| CSV | File đã hoàn tất từ nguồn | Path, encoding, delimiter, schema, fingerprint | File ghi dở, cột đổi, ID mất leading zeros |
| Database | Bounded query/snapshot hoặc connector | Table/key, extraction scope, source version | Snapshot không nhất quán, tải nặng nguồn |
| Event log | Consumer theo partition/offset | Topic, partition, offset, event key/time/schema | Duplicate, ordering, lag và retention |

Python thường đảm nhiệm giao tiếp HTTP/files/DB và chuẩn bị envelope kỹ thuật.
Connector như dlt hỗ trợ các cơ chế có sẵn, nhưng vẫn cần source contract và key/state đúng.
Kafka là một nguồn phân phối event log trong kiến trúc phù hợp; không thay nơi lưu raw dài hạn theo mặc định.

## Raw có nghĩa gì?

Raw giữ representation được phép tiếp nhận với độ trung thực đủ audit/replay theo contract.
Có thể giữ original payload hoặc representation đã qua normalization kỹ thuật được ghi rõ.
Giải nén, xác nhận envelope/schema và loại/tokenize trường bị cấm lưu có thể xảy ra trước load.
Business cleaning, allocation hoặc tính metric cần phân biệt với các thao tác tối thiểu đó.

Raw grain cần ghi rõ: một response/page, một source event/version, hay một row trong snapshot? JSON order chứa ba items có thể là một raw document nhưng thành ba line records sau flatten. So row counts giữa hai lớp phải có phép ánh xạ grain, không đòi số rows luôn bằng nhau.

| Cách giữ | Phục vụ gì? | Phần có thể mất |
| --- | --- | --- |
| Original bytes + headers/context cần thiết | Audit format/parser, replay representation gốc | Bị giới hạn bởi privacy, access và retention |
| Parsed payload/source-shaped rows | Dễ query và giữ source values theo schema đã chọn | Original whitespace, numeric spelling, duplicate JSON keys hoặc field representation |
| Typed Parquet derivative | Scan typed data, dùng chung giữa engines | Không thay original payload nếu conversion đã bỏ field/ép sai type |
| Current raw snapshot được replace | Modeling current state khi nguồn nhỏ | History nếu không version/archive snapshot |

Không gọi bản đã normalize là original bytes. Nếu giữ cả payload và typed derivative, nối bằng raw record/batch ID và parser/schema version để biết mapping nào đã tạo output. Raw không phải nơi lưu mọi secrets/PII bất kể quyền và retention.

| Raw artifact | Vai trò |
| --- | --- |
| Payload/records/files | Input có thể đọc lại |
| Batch/source/entity identity | Phân biệt lần tiếp nhận và business scope |
| Source sequence/version/cursor | Biết vị trí hoặc thứ tự thay đổi |
| Extracted_at/loaded_at | Biết dữ liệu được đọc và nhận lúc nào |
| Schema version/fingerprint/counts | Phát hiện thay đổi và kiểm đếm |
| Completion state | Xác định input đã sẵn sàng cho transform |
| Owner/access/retention | Giới hạn sử dụng, bảo vệ và thời hạn giữ |

## Flow hoàn tất load

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
    participant S as Source
    participant L as Loader
    participant R as Raw destination
    participant C as State / ledger
    L->>S: Read phạm vi xác định
    S-->>L: Payload + source context
    L->>R: Write payload + batch metadata
    L->>R: Validate completion theo protocol
    R-->>L: Complete / durable acknowledgement
    L->>C: Commit state hoặc mark success
    Note over L,C: Retry/reconcile nếu không biết write đã hoàn tất chưa
```

Sink và external checkpoint cần protocol phối hợp khi không cùng một transaction.
Transaction tại một phía không tự chứng minh exactly-once trên toàn hệ thống.

## Raw tables hay raw files?

Raw schema trong warehouse có thể là đích load trực tiếp.
Raw files trên object storage hữu ích cho replay, nhiều engines hoặc payload/file workflows.
JSON giữ cấu trúc linh hoạt; CSV cần schema/encoding rõ; Parquet thuận tiện cho typed columnar reads.
Định dạng Parquet không tự tạo transactional table hoặc source-state policy.

## Replay, backfill và re-extract

| Concept | Ý nghĩa |
| --- | --- |
| Replay raw | Dùng lại input/version đã giữ để xử lý lại |
| Backfill | Tính lại một phạm vi lịch sử hoặc các keys bị ảnh hưởng |
| Re-extract | Đọc lại source; source có thể đã thay đổi so với lần trước |

Raw retention quyết định replay được tới đâu; business history không tự xuất hiện nếu nguồn chỉ cung cấp current state.

## Handoff trước clean/model

Loader chuyển **references + manifest**, không chỉ câu “ingest xong”. Manifest cần diễn đạt source/entity/tenant scope, input IDs/checksums, source cutoff hoặc snapshot token khi có, counts theo grain, schema version và completion evidence. Các fields cụ thể do architecture quy định; không coi JSON manifest như một giao thức transaction phổ quát.

Downstream kiểm tra scope đủ, đọc đúng batch/version và ghi lại input đã dùng. Nếu raw append có overlap từ các lần extract, clean cần resolve duplicates/source versions trước modeling; append thêm vào raw không có nghĩa append trực tiếp vào sales fact.

## Ranh giới hiểu đúng

Load thành công cần có bằng chứng input hoàn tất, không chỉ không có exception.
Raw không mặc định là bản backup độc lập hoặc nơi ai cũng được đọc.
Nguồn: [Python/API nền tảng](../../../01_Foundation/03_API/manual/README.md), [Kafka](../../03_Kafka/manual/README.md), [Parquet overview](https://parquet.apache.org/docs/overview/).
Tiếp: [04 · Clean và standardize](04_clean_standardize.md).

Đọc sâu: [09 · Incremental, dedup, watermark và late data](09_incremental_state_and_late_data.md), [10 · Case ingest → freshness → build → reconcile](10_ingest_to_publish_case.md). Nội dung kiến trúc được bổ sung **27/10/2026**; API/formats có nguồn official tại manual tương ứng.
