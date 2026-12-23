# 09 · Incremental, lookback, dedup, watermark và late data

Đầu vào: source contract, data/time grain, state đã commit và khả năng đọc lại. Đầu ra: thay đổi được tiếp nhận/áp dụng đúng, scope cần tính lại và đường recovery có thể giải thích. Các ví dụ là thiết kế tham chiếu, không giả định một connector tự xử lý mọi trường hợp.

## 1. Đặt concept vào đúng stage

| Concept | Stage/trách nhiệm | Câu hỏi nó trả lời |
| --- | --- | --- |
| Incremental extraction | Loader đọc nguồn | Lần này lấy new/changed records nào? |
| Incremental loading/apply | Loader/sink theo convention | Ghi append, replace hay áp update/delete như thế nào? |
| Incremental model | Transform trên dữ liệu đã load | Output keys/groups nào cần tính và ghi lại? |
| Lookback/overlap | Read hoặc recompute scope | Đọc lại bao xa để nhận changes muộn theo giả định? |
| Dedup | Raw delivery hoặc clean/canonical state | Bản nào là delivery lặp, bản nào là change thật? |
| Source high-water mark | Ingestion state | Giá trị/sequence đã tiếp nhận tới đâu theo contract? |
| Streaming event-time watermark | Stateful stream computation | Khi nào engine có thể bỏ state/khép window theo operation? |
| Checkpoint | Recovery theo component | Restart cần đọc/khôi phục vị trí và state nào? |
| Idempotency | Effect tại sink/output boundary | Áp lại cùng batch có làm nhân tác động nghiệp vụ không? |
| Reconciliation | So các lớp cùng scope/as-of | Keys, amounts, coverage có khớp contract không? |

Tên “incremental load” có thể bao gồm cả extract và apply tùy tool. Khi mô tả architecture, luôn tách **đọc gì → giữ gì → tính lại gì → ghi thế nào**. Nguồn về các lựa chọn loader: [dlt incremental loading](https://dlthub.com/docs/general-usage/incremental-loading).

## 2. Chọn change signal theo khả năng nguồn

| Nguồn bảo đảm gì? | Có thể chọn | Phần còn phải giải quyết |
| --- | --- | --- |
| Append-only, ID tăng, không sửa/xóa cũ | ID/sequence cursor | Gaps/retention, delivery duplicates, ID scope |
| Mỗi update đều tăng marker đáng tin | `updated_at`/version polling | Ties, source consistency, deletes và độ trễ xuất hiện |
| Có ordered changelog/CDC | Source positions + operations | Snapshot bootstrap, retention, ordering theo scope |
| Chỉ có current full export | Versioned snapshot + compare | Snapshot phải complete; chi phí scan/history |
| Báo cáo nguồn được restate trong 30 ngày | Re-fetch affected report dates | Window là giả định nghiệp vụ, không phải guarantee mọi corrections |

`created_at` chỉ bắt inserts nếu update không đổi field đó. ID tăng cũng không bắt sửa amount của ID cũ. Không có change signal đáng tin thì một câu WHERE “sau lần trước” không tạo ra khả năng incremental mà nguồn không có.

Deletes cần tombstone/change event hoặc diff với **complete snapshot cùng scope**. Key không nằm trong page/delta hiện tại không chứng minh nó đã bị xóa.

## 3. Ba đồng hồ của late-arriving data

| Field | Ví dụ | Dùng để quyết định |
| --- | --- | --- |
| `event_time` / business date | Đơn đặt ngày 20 | Metric thuộc ngày nào? |
| `source_updated_at` / source sequence | Đơn được sửa ngày 27 | Polling/version nào có thể bắt thay đổi? |
| `loaded_at` / batch commit | Pipeline nhận ngày 28 | Hệ thống đã biết input từ khi nào? |

**Đơn ngày 20 được sửa ngày 27:** polling theo updated_at ngày 27 có thể bắt bình thường; không cần mở lookback về order_date ngày 20 chỉ để phát hiện update. Sau đó model vẫn phải cập nhật mart ngày 20.

**Update mang marker ngày 25 nhưng ngày 27 mới xuất hiện ở API:** cursor đã đi qua marker đó có thể bỏ sót; overlap theo source-update time giúp nếu change còn nằm trong cửa sổ. Hai trường hợp đều “muộn” theo cách nói thường ngày nhưng cần xử lý khác nhau.

## 4. Lookback hoạt động thế nào và giới hạn ở đâu?

Giả định H là committed source timestamp `2026-10-27T00:00:00Z`, D là 2 ngày. Lần đọc mới lấy từ L = H − D = ngày 25, với upper bound U cố định nếu source hỗ trợ, ví dụ `[L, U)`. Những thay đổi đã lấy trong overlap sẽ xuất hiện lại; sink/canonical layer phải xử lý identity/version.

| Change | Kết quả với lower bound ngày 25 | Xử lý |
| --- | --- | --- |
| Event ngày 20, marker ngày 27 | Được chọn theo marker | Recompute business date ngày 20 |
| Marker ngày 26, hôm nay mới thấy | Trong overlap | Dedup/upsert theo version, không cộng thêm hai lần |
| Marker ngày 23, hôm nay mới thấy | Ngoài overlap | Periodic full comparison, targeted repair hoặc cơ chế nguồn tốt hơn |
| Amount đổi nhưng marker giữ nguyên ngoài cửa sổ | Polling không thấy | Source contract/CDC/snapshot reconciliation phải giải quyết |

Chọn D từ source lateness/correction policy, quan sát thực tế, mức mất dữ liệu chấp nhận được và scan cost. Không có giới hạn lateness đáng tin thì không được nói cửa sổ hữu hạn bảo đảm completeness. Có thể đo distribution `loaded_at - source_updated_at`, nhưng clock lỗi hoặc marker sai làm phép đo đó kém tin cậy.

dlt gọi cơ chế đọc lùi tương ứng là lag/attribution window, với unit theo cursor type; không mặc định mọi `lookback=2` đều nghĩa hai ngày. [dlt lag](https://dlthub.com/docs/general-usage/incremental/lag). dbt microbatch có lookback theo batch semantics của nó; phân biệt với một SQL filter tự viết.

## 5. Timestamp ties, pagination và checkpoint

Nếu O1/O2 cùng marker 10:00 mà chỉ O1 đã commit, chuyển ngay sang `updated_at > 10:00` có thể bỏ O2. Có thể dùng tuple `(updated_at, entity_id)` khi source thật sự hỗ trợ filter/order đó, hoặc inclusive overlap cùng dedup thích hợp.

Tuple giải quyết ties giữa entities, không tự phát hiện hai updates cùng entity có cùng timestamp resolution. Opaque page token là continuation của một request scope; không tự là high-water mark bền vững cho lần chạy sau.

High-water mark quan sát được khác coverage upper bound đã chứng minh. `MAX(updated_at)=U` trên vài rows không chứng minh mọi page/shop trước U đã nhận đủ. Chỉ advance state theo protocol khi scope tương ứng đã commit; semantics empty batch/upper bound cần do nguồn và loader xác định.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
    participant S as Source
    participant L as Loader
    participant R as Raw + manifest
    participant C as Ingest state
    L->>C: Read H và state version
    L->>S: Read bounded scope với overlap
    S-->>L: Pages / positions / schema context
    L->>R: Commit stable batch identity
    R-->>L: Durable completion evidence
    L->>C: Advance theo contract + concurrency guard
    Note over R,C: Crash ở giữa phải reconcile/replay an toàn
```

Nguồn cơ chế cursor: [dlt cursor](https://dlthub.com/docs/general-usage/incremental/cursor). Chi tiết Python/state ở [manual Python](../../../01_Foundation/01_Python/manual/03_state_and_recovery.md).

## 6. Dedup không phải xóa mọi row trùng business key

| Tình huống | Identity/policy phù hợp | Hành vi |
| --- | --- | --- |
| Retry cùng raw batch/file | Stable batch/object ID + checksum | No-op/resume khi cùng nội dung; conflict nếu nội dung đổi |
| Hai extracts overlap trả cùng source version | Tenant + entity key + source version | Giữ lineage deliveries; canonical state chỉ áp version một lần |
| Event được deliver hai lần | Event identity trong đúng source scope | Canonical event không bị đếm đôi |
| Một order có version 1 rồi 2 | Business key + source ordering | Current state chọn v2; history có thể giữ cả hai |
| Cùng key/version nhưng payload khác | Conflict rule, evidence | Hold/resolve; không chọn ngẫu nhiên theo thứ tự arrival |

Raw có thể cố ý giữ nhiều deliveries để audit; clean/canonical layer mới resolve về event/version/state theo contract. Cùng payload hash chưa chắc là cùng business event: hai payments thật có thể có amount giống nhau. Hash là dấu vết nội dung theo canonicalization đã chọn, không tự thay business identity.

`ROW_NUMBER()` chỉ triển khai rule mà mình khai báo. Order theo loaded_at mới nhất có thể khiến version cũ tới muộn ghi đè version mới. Source ordering đáng tin có ưu tiên trước arrival tie-break; nếu không có thứ tự đủ nghĩa thì phải có conflict policy.

## 7. Idempotency tại ba boundary

Với cùng input identity và logic, áp batch lại không được tạo thêm business effect: `F(F(state, batch), batch) = F(state, batch)`. Có thể có nhiều attempt logs; điều cần ổn định là trạng thái nghiệp vụ theo contract, không phải mọi timestamp/log giống byte-for-byte.

| Boundary | Ví dụ | Khi retry cần làm |
| --- | --- | --- |
| Raw commit | Batch B27 đã complete nhưng response timeout | Tìm B27/checksum/commit rồi resume/no-op |
| Canonical/model apply | Upsert cùng entity/version hoặc replace complete affected scope | Không append thêm amount chỉ vì thêm một attempt |
| Publish | Candidate C27 đã được consumer pointer chấp nhận | Reconcile release pointer trước khi promote/lặp side effect |

MERGE không tự bảo đảm idempotency: source key trùng, winner nondeterministic, additive update hoặc wrong match predicate vẫn có thể làm kết quả sai. Sink atomicity, concurrency/single-writer policy và version guards phải phù hợp deployment.

## 8. Incremental modeling: tìm affected keys rồi đọc đủ group

Giả sử O1 có L1=100000, L2=50000. Refund mới của L1=20000 làm O1 net=130000. Nếu chỉ aggregate row L1 vừa thay đổi, output O1 thành 80000 và mất L2. Bắt change và tính lại group là hai bước khác nhau.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Changed source keys / new raw batches"] --> K["Affected lines / orders"]
    K --> G["Old + new business groups"]
    G --> I["Read complete canonical inputs của scope"]
    I --> R["Recompute model"]
    R --> A["Apply complete replacement / merge + deletes"]
    A --> Q["Reconcile với cùng input/as-of"]
```

Channel đổi web → app thì cả web cũ và app mới bị ảnh hưởng. Nếu group web không còn rows, upsert chỉ kết quả mới không xóa group cũ; cần explicit delete/replace scope theo engine. Order cancelled/deleted cũng phải loại đóng góp cũ, không chỉ bỏ row delta khỏi SELECT.

Late-arriving dimension khác late fact: giữ fact vào unknown member hay hold theo contract; khi dimension tới, repair lookup và các marts/history được phép restate. Join theo segment hiện tại khác segment tại transaction time; xem [SQL temporal JOIN](../../../01_Foundation/02_SQL/manual/02_joins_for_analysis.md).

Incremental output phải khớp rebuild đúng trên cùng canonical input/logic/as-of. dbt `is_incremental()`, `unique_key` và write strategy triển khai các phần của thiết kế; không thay source detection hoặc scope completeness. [dbt incremental models](https://docs.getdbt.com/docs/build/incremental-models).

## 9. Streaming watermark không phải source polling cursor

Trong event-time window aggregation phù hợp, watermark thường tiến từ event-time progress và allowed delay, giúp quản lý state/output theo query semantics. Nó không advance API checkpoint hay chứng minh mọi event trước mốc đó đã tới.

Ví dụ stream shipment window chọn delay hai giờ: dữ liệu nằm trong delay được hỗ trợ theo guarantee của operation; dữ liệu trễ hơn có thể được xử lý hoặc không, không có guarantee mọi record muộn đều được giữ. Không nói mọi record cũ hơn watermark luôn bị drop ở mọi query. [Spark watermark guarantees](https://spark.apache.org/docs/latest/streaming/apis-on-dataframes-and-datasets.html#semantic-guarantees-of-aggregation-with-watermarking).

Raw retention + batch repair có thể phục hồi metric ngoài streaming policy nếu architecture lưu đủ input; checkpoint của stream chỉ phục vụ recovery tương thích của query, không thay raw archive. Học thêm [Spark state/watermark/checkpoint](../../02_Spark/manual/03_reliability_performance_streaming.md).

## 10. Chọn cách xử lý theo case

| Case | Cách phối hợp | Evidence cần giữ |
| --- | --- | --- |
| Daily orders API sửa đơn cũ | Updated marker polling + overlap + canonical version guards + affected dates | Source scope, cursor, raw batches, changed keys và reconciliation |
| Daily CSV snapshot nguồn nhỏ | Commit complete files + versioned snapshot + key diff | Manifest/header/schema, checksum, snapshot coverage |
| Report ads có attribution restatement | Re-fetch report dates theo policy + replace complete metric grain | Report parameters, timezone/window/version và source totals |
| Kafka events vào stateful windows | Event identity, positions, checkpoint, watermark + late repair | Topic/partition/offset, event-time policy, sink commits |
| Source không có marker/delete signal đáng tin | Full/scope comparisons hoặc thương lượng CDC/export contract | Giới hạn đã biết và repair coverage, không gắn nhãn complete quá mức |

Đủ hiểu khi có thể nói change nào được nhận, change nào có thể lọt, state nào được commit và business output nào phải thay. Tiếp: [10 · Case ingest → freshness → build → reconcile → publish](10_ingest_to_publish_case.md). Nguồn official đối chiếu **27/10/2026**; các protocol/case là thiết kế học kiến trúc.
