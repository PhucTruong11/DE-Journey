# 04 · Transform sau Load: clean, standardize và bảo vệ nghĩa dữ liệu

**Input:** raw batch/version đã complete trong scope, source schema/semantics, identity và time policy. **Output:** canonical typed records, trạng thái lỗi/coverage, current state/history theo contract; đủ bằng chứng để modeling quyết định sử dụng.

## 1. Cleaning nằm giữa ingestion và modeling

| Ranh giới | Trách nhiệm | Chưa chứng minh được điều gì? |
| --- | --- | --- |
| Ingestion/raw | Nhận input, giữ payload/representation và metadata đủ replay; xác nhận load completion | Rows parse được hoặc metric đã đúng |
| Clean/standardize | Diễn giải fields theo version, chuẩn hóa representation, kiểm type/domain, giải thích rejects | Một cấu trúc fact/mart đã trả lời đúng focus question |
| Resolve state/history | Apply identity/version/delete rules; giữ history cần thiết | Current state đủ để trả lời mọi câu hỏi as-of |
| Modeling | Tổ chức facts/dimensions/marts, grain, eligibility, JOIN và attribution theo metric | Toàn graph đã được publish đồng nhất |

Đây là các trách nhiệm logic, không bắt buộc bốn services hoặc bốn bản sao dữ liệu. Trong ELT, raw được load trước rồi transform trên SQL engine/Spark; Python cũng có thể xử lý sau raw load nếu ghi rõ compute và I/O. Đọc [case ingest → publish](10_ingest_to_publish_case.md) để thấy các boundary trong cùng pipeline.

## 2. Parse, normalize và validate là ba việc khác nhau

| Bước | Câu hỏi | Ví dụ |
| --- | --- | --- |
| Decode/parse | Bytes/string có được diễn giải theo format đã chốt? | UTF-8, JSON, ISO date, decimal text |
| Normalize | Các representation tương đương được đưa về dạng nào? | Unicode NFC, trim field cho phép, enum mapping, UTC instant |
| Type/range check | Có biểu diễn an toàn ở canonical/target type? | BIGINT range, decimal scale/precision, timestamp precision |
| Domain/semantic check | Giá trị có đúng nghĩa của field trong scope? | Currency thuộc tập cho phép; quantity nguyên không âm |
| Cross-field/reference check | Fields/keys có nhất quán với nhau và nguồn liên quan? | Business date khớp timezone; line tham chiếu order tồn tại |

CAST thành công chỉ kiểm một phần. Chuỗi `"0012"` cast sang 12 không lỗi nhưng mất identity; `"03/04/2026"` có thể thành hai ngày khác nhau theo parser setting. Hàm TRY_CAST ở engine hỗ trợ trả NULL khi lỗi cũng cần `parse_ok`, original value và error reason; không COALESCE lỗi thành 0.

## 3. String/text: chọn policy theo loại field

| Field | Canonical policy phù hợp nếu contract cho phép | Không tự làm |
| --- | --- | --- |
| Business ID | Giữ string, leading zeros, case và scope; kiểm pattern/length | Ép numeric, padding số 0 để đoán ID mất, lowercase mọi IDs |
| Display name | Unicode NFC; trim/collapse whitespace theo rule riêng | Bỏ dấu tiếng Việt hoặc đồng nhất những người trùng tên |
| Enum/code | Trim + mapping có version, unknown category được flag | Dùng tự do text mới làm enum hợp lệ |
| Search/match key | Tạo cột riêng bằng casefold/normalization có chủ đích | Ghi đè tên gốc hoặc coi search equality là entity identity |
| Free text/address | Bảo toàn nội dung cần thiết; giới hạn length/encoding hợp đồng | Collapse newlines/whitespace khi làm mất cấu trúc hoặc ý nghĩa |

Hai chuỗi nhìn giống nhau có thể khác Unicode code points. NFC xử lý canonical equivalence; NFKC còn biến đổi compatibility forms nên có thể gộp distinctions mà hệ thống cần giữ. Không bỏ ký tự không đọc được bằng `errors='ignore'` rồi quên lỗi decode; giữ raw reference và phân loại. [Python Unicode normalization](https://docs.python.org/3/library/unicodedata.html), [string methods](https://docs.python.org/3/library/stdtypes.html#str.casefold).

## 4. Missing, null, empty, unknown và zero cần phân biệt

| Source representation | Nghĩa có thể có | Canonical handling |
| --- | --- | --- |
| JSON không có key | Field không được gửi, schema cũ hoặc patch không đổi field | Giữ presence/operation semantics; không tự xóa state cũ |
| JSON `null` | Explicit null theo source contract | Áp required/optional/clear-value policy |
| CSV empty cell / `""` | Empty string hoặc null token theo CSV contract | Parse theo field-specific null policy |
| Chuỗi `"null"`, `"N/A"` | Literal text hoặc marker của exporter | Chỉ map nếu source version khai báo |
| Amount `0` | Giá trị zero thực sự | Giữ zero, không gộp với missing |
| FK chưa biết | Unknown dimension, late reference hoặc integrity lỗi | Unknown member/hold/quarantine theo mức quan trọng |

Không dùng chung `if not value` cho mọi trường hợp: Python coi cả `None`, empty string và 0 là falsy. Missing trong partial-update event khác missing trong full snapshot. NULL ở optional name có thể chấp nhận, NULL ở line amount không tự biến một giao dịch bán thành zero.

## 5. Money, units và date/time

Tiền cần currency, unit, precision/scale, rounding và range. Decimal từ chuỗi giữ representation số chính xác hơn đi vòng qua binary float, nhưng Decimal vẫn có NaN/Infinity: phải kiểm finite. Với VND integer contract, phần lẻ là reject hoặc policy xử lý được duyệt; không âm thầm truncate. `NUMERIC(p,s)` của PostgreSQL có thể round theo scale khi ghi, nên validate trước nếu contract cấm rounding. [Decimal](https://docs.python.org/3/library/decimal.html), [PostgreSQL numeric](https://www.postgresql.org/docs/current/datatype-numeric.html).

| Time field | Cần giữ gì? | Bẫy |
| --- | --- | --- |
| Business date | Một ngày nghiệp vụ, calendar/cutoff rõ | Tự thêm midnight/UTC rồi coi như source cung cấp instant |
| Event instant | Timestamp + offset/zone policy, canonical UTC phù hợp | Timestamp naive được đoán là local timezone của máy |
| Local business datetime | Local value + zone và DST ambiguity policy khi có | Chỉ gắn tzinfo là đã giải quyết mọi thời điểm DST mơ hồ |
| Source update / loaded time | Dùng đúng vai trò version/arrival | Thay business day bằng load day hoặc đảo source ordering |

Parse format đã chốt; ngày như `03/04/2026` không được tự đoán DD/MM hay MM/DD. Timestamp UTC ngày 19 có thể thuộc ngày nghiệp vụ 20 ở UTC+07. Mất offset, đổi timezone, đổi milliseconds↔seconds hoặc date↔timestamp là thay đổi contract có thể đổi partitions và metric. [Python datetime](https://docs.python.org/3/library/datetime.html), [PostgreSQL date/time](https://www.postgresql.org/docs/current/datatype-datetime.html).

## 6. Dedup và state: parse đúng chưa chắc chọn đúng version

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Complete raw + schema/version"] --> P["Parse / normalize / domain checks"]
    P --> V["Identity + exact retry / conflict / source ordering"]
    P --> Q["Quarantine + field errors + original reference"]
    V --> S["Typed versions / current state / history"]
    V --> C["Conflict held + affected keys"]
    S --> G["Coverage + state + conservation gate"]
    Q --> G
    Q -. "latest key invalid / hold state scope" .-> S
    C --> G
    G -->|pass| M["Modeling theo metric/grain contract"]
    G -->|fail| H["Hold candidate; serving release trước"]
```

Exact retry cần identity/source version và bằng chứng payload tương đương trong protocol. Cùng key/version nhưng payload khác là conflict, không phải duplicate để DROP. Hai customers có tên normalize giống nhau vẫn là hai entities nếu keys khác.

Current state cần ordering từ nguồn đáng tin và delete semantics. Không lọc tombstone/cancel trước chọn winner rồi làm record cũ sống lại. **Version mới không parse được không cho phép tự quay về version cũ rồi gọi đó là current state đầy đủ.** Giữ key/scope bị ảnh hưởng, chặn gate hoặc công bố staleness theo policy rõ. [Incremental/state/late data](09_incremental_state_and_late_data.md).

## 7. Schema drift có cả cấu trúc lẫn nghĩa

| Change | Kiểm tra | Quyết định |
| --- | --- | --- |
| Thêm optional field | Reader/model có cho phép unknown fields? Default/missing nghĩa gì? | Có thể compatible, nhưng vẫn ghi schema version và kiểm consumers |
| Rename/drop field | Mapping cũ còn nhận diện được không? | Breaking nếu consumer chưa có migration |
| String → number/date hoặc đổi scale | Parse/range/precision có mất thông tin? | Explicit adapter/schema version, không auto-infer rồi overwrite |
| CSV đổi thứ tự cột | Header mapping, duplicate headers, expected fields | By-name có thể an toàn; positional mapping có thể sai hoàn toàn |
| Swap values hai cột cùng type | Cross-field/domain/independent reconciliation | Schema fingerprint có thể không đổi |
| Unit/time basis/enum đổi | Source contract và metric impact | Semantic change dù tên/type không đổi |

Parquet typed schema bảo vệ encoding/type interpretation theo file metadata; không chứng minh `gross_amount` chứa đúng gross hoặc source đang dùng đúng đơn vị. Tương tự string có cú pháp ISO chưa chứng minh là order date thay vì ship date. [Parquet logical types](https://parquet.apache.org/docs/file-format/types/logicaltypes/).

Không normalize tên cột rồi mặc định coi an toàn: `Order ID`, `order_id` có thể collide sau mapping. Phát hiện duplicate/collision, kiểm explicit field map và giữ source schema gốc. Quy trình v1→v2 cần đọc song song, compare keys/totals/errors, backfill/reconcile scope tác động rồi release; xem [case cleaning/schema evolution](11_cleaning_and_schema_evolution_case.md).

## 8. Quarantine là dữ liệu có trạng thái, không phải thùng rác

| Metadata | Dùng để làm gì? |
| --- | --- |
| Raw batch/file/row hoặc event offset | Tìm đúng input ban đầu, không chỉ bản đã clean |
| Source schema/contract version | Biết parser/mapping nào được áp |
| Field path + original value/presence + error code | Phân biệt field missing, parse fail, domain fail |
| Normalization/code/mapping version | Replay đúng logic hoặc so v1/v2 |
| Affected key/partition, severity, resolution | Quyết định candidate/scope nào phải hold |
| Reprocess invocation + prior disposition | Theo dõi sửa lỗi, tránh ghi accepted lặp |

Original value có thể tham chiếu raw được kiểm soát truy cập thay vì sao chép PII vào logs. Raw retention/quyền hạn vẫn áp dụng cho rejects. Quarantine replay cần giữ source identity và sink idempotency; khi đổi logic, ghi một processing version mới, không sửa raw rồi mất bằng chứng.

## 9. Row accounting và accepted scope

Với cùng batch/row grain và policy disposition loại trừ nhau, có thể ghi:

`raw rows = accepted candidate rows + quarantined rows + exact retries suppressed + conflicts held`

Chốt thứ tự phân loại để một row không bị đếm cả reject và duplicate. Accepted ở đây là versions hợp lệ sau phân loại, chưa có nghĩa mọi row đều thành current-state row hay eligible sales. Các bước resolve state, eligibility và aggregate cần ledger/conservation riêng. Explode JSON thành nhiều lines phải đối soát bằng parent-child lineage, không ép row count 1:1.

| Policy publish | Điều kiện |
| --- | --- |
| Hold toàn candidate | Critical field lỗi, coverage chưa đủ, conflict chưa giải quyết hoặc semantics chưa xác nhận |
| Publish scope độc lập đạt chuẩn | Scope có completeness riêng, dependencies không kéo theo phần bị lỗi; consumer thấy coverage/as-of đúng |
| Publish partial được chấp thuận | Metric/product contract cho phép thiếu phần cụ thể, exclusions và impact có thể giải thích |

Đưa lỗi sang quarantine **không** làm nguồn thành complete và không cho phép gọi tổng accepted là tổng doanh thu toàn ngày. Count khớp vẫn chưa chứng minh amount đúng; raw amount không parse được thì không có trusted total để cộng rồi tuyên bố reconcile.

## 10. Handoff sang modeling

Giao dataset kèm grain, typed schema, identity/version, time/currency/unit, reference status, accepted/held scope và logic/input versions. Modeling vẫn phải chốt population, JOIN cardinality, history lookup, measures và attribution. Bảng sạch representation chưa tự là fact đúng business.

Đọc [case raw → clean và schema migration](11_cleaning_and_schema_evolution_case.md), [SQL JOIN/window](../../../01_Foundation/02_SQL/manual/README.md), [metadata/operations](06_metadata_quality_operations.md). Tiếp trục chính: [05 · Modeling và serving](05_model_serve_insight.md).

Đối chiếu nguồn chính thức **27/10/2026**; các policies cụ thể phải được chốt theo source/product contract.