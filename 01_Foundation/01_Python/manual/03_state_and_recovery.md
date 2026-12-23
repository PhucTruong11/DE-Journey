# 03 · State, idempotency và recovery của ingestion

Pipeline cần biết không chỉ “đang đọc tới đâu” mà cả “phần nào đã được ghi bền vững”. Python thường quản lý boundary này giữa source, raw sink và state store; sai boundary có thể gây mất dữ liệu dù từng request đều thành công.

## 1. Input và output của recovery

| Input | Output cần tạo |
| --- | --- |
| Source change/snapshot contract | Extract scope có thể mô tả và đọc lại |
| Checkpoint trước + interval | Request boundaries và trạng thái dự kiến |
| Sink load result | Bằng chứng commit, batch/object/job IDs |
| Failure hoặc timeout | Quyết định retry/replay/hold có giới hạn |
| Logic/config/schema versions | Run record giải thích được output |

## 2. Bốn loại trạng thái dễ nhầm

| Trạng thái | Ý nghĩa | Không được suy ra |
| --- | --- | --- |
| Next-page cursor | Vị trí request tiếp trong một truy vấn nguồn | Token luôn còn dùng được ở run sau |
| Change watermark | Giá trị/sequence giới hạn phạm vi changes | Mọi thay đổi cũ chắc chắn đã tới |
| Committed checkpoint | Điểm pipeline xác nhận theo sink/state protocol | Dữ liệu serving đã đạt business gate |
| Serving release | Version output đã được công bố | Có thể bỏ raw hoặc không cần lineage |

Một ingestion có thể checkpoint sau raw commit hợp lệ, trong khi transform sau đó fail. Nếu raw đủ replay, sửa transform rồi chạy lại từ raw; không nhất thiết kéo lại source hoặc rollback cursor ingestion vì lỗi mart.

## 3. Cursor và timestamp ties

Giả sử source có O101 và O102 cùng `updated_at=10:00`. Nếu batch chỉ ghi checkpoint `10:00` sau O101 rồi request `updated_at > 10:00`, O102 có thể bị bỏ sót.

Nếu source hỗ trợ ordering/filter thích hợp, cặp `(updated_at, order_id)` trong một shop giúp phân biệt các records cùng timestamp. Query tiếp dùng điều kiện “timestamp lớn hơn, hoặc timestamp bằng và ID lớn hơn”.

```python
last = ("2026-10-26T10:00:00Z", "O101")
candidate = ("2026-10-26T10:00:00Z", "O102")
assert candidate > last
```

Assertion đúng với fixed-format UTC timestamps và IDs fixture. Đây là minh họa ordering; API phải thực sự hỗ trợ semantics đó, không thể ép một opaque cursor thành tuple phía client.

Cặp timestamp/ID giải quyết ties giữa entities, chưa phân biệt hai lần sửa **cùng entity trong cùng độ phân giải timestamp**. Nguồn cần sequence/version đủ tin cậy hoặc phương án snapshot/CDC/reconciliation khác.

## 4. Late updates, overlap và deletes

`order_date` là ngày nghiệp vụ; đơn cũ có thể được sửa hôm nay. Incremental theo order date sẽ bỏ sót update nếu nguồn không bảo đảm date đó thay đổi.

Lookback/overlap đọc lại một khoảng changes để giảm rủi ro tới muộn trong phạm vi đã chọn; sink phải dedup/upsert theo key/version. Overlap không đảm bảo bắt mọi thay đổi ngoài cửa sổ hoặc marker nguồn không thay đổi.

Delete cần tombstone/change event, source snapshot diff hoặc cơ chế đối soát phù hợp. Không nhìn thấy key trong một page không đủ để kết luận entity đã bị xóa.

Giữ fixed extract boundary khi nguồn hỗ trợ snapshot/upper bound giúp mô tả batch. Source không hỗ trợ snapshot consistency thì phải ghi giới hạn đó, không gọi nhiều pages là một snapshot hoàn toàn nhất quán.

## 5. Identity của batch và records

Record key nhận diện entity/event trong scope. Source version/sequence phân biệt các trạng thái của key. Batch ID nhận diện một lần đóng gói hoặc phạm vi load; run ID nhận diện một lần thử thực thi.

Retry có thể tạo run ID mới nhưng dùng lại batch/input identity để sink không nhân dữ liệu. Không dùng duy nhất timestamp ngẫu nhiên mỗi retry rồi coi mọi lần là batch mới.

Checksum giúp nhận diện payload đã nhận; phải rõ checksum raw bytes hay normalized values. Cùng key không đồng nghĩa cùng payload; cùng batch ID với nội dung khác cần conflict policy, không im lặng bỏ qua.

## 6. Load/commit protocol

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
    participant P as Python worker
    participant S as Source
    participant R as Raw sink
    participant C as State store
    P->>C: Read committed checkpoint + version
    P->>S: Request bounded source scope
    S-->>P: Page / records + next position
    P->>R: Write batch with stable identity
    R-->>P: Confirm durable commit / load result
    P->>C: Advance with concurrency guard
    C-->>P: State committed
```

Sơ đồ là protocol minh họa. Nếu raw và state cùng DB, có thể dùng transaction phù hợp. Nếu ở hai hệ thống, thứ tự ghi không tự trở thành distributed transaction: phải xử lý replay từ checkpoint cũ và xác nhận lại commit khi response bị mất.

Nhiều workers ghi cùng source checkpoint có thể overwrite nhau. Serialize theo source/partition hoặc dùng version/CAS/lease theo state-store capabilities; một biến Python trong RAM không giải quyết concurrency giữa processes.

## 7. Failure cases và hành vi cần có

| Điểm lỗi | Trạng thái có thể đã tồn tại | Hành vi recovery |
| --- | --- | --- |
| Request source timeout | Chưa biết page đã nhận đủ hay chưa | Retry scope theo contract; không advance checkpoint |
| Raw đang ghi dở | Partial files/rows | Reader chưa coi batch là committed |
| Sink đã commit, response mất | Raw đủ nhưng worker nghĩ fail | Kiểm tra load/batch identity; retry idempotent |
| Crash sau raw commit, trước state | Checkpoint cũ, raw đã có | Replay không nhân raw/business rows |
| State advance trước raw commit | Có thể bỏ qua dữ liệu khi restart | Tránh thiết kế này; cần repair/reconciliation |
| Transform fail sau raw commit | Input raw đã bền vững | Giữ serving release, replay transform từ raw |
| Opaque cursor hết hạn | Không đọc tiếp được bằng token cũ | Fallback/restart theo source contract, dedup phạm vi overlap |

“Exactly once” chỉ có ý nghĩa khi nêu rõ scope và cơ chế phối hợp. Idempotent raw writes không tự đảm bảo mọi external side effect đều chỉ xảy ra một lần.

## 8. Retry budget và loại lỗi

Timeout, 429 và một số lỗi dịch vụ có thể tạm thời; thử lại có giới hạn/backoff/jitter và theo `Retry-After` khi áp dụng. Schema sai, invalid credentials hoặc amount không parse được cần xử lý nguyên nhân thay vì chờ vô hạn.

Giới hạn tổng thời gian hoặc số attempts tránh worker chiếm tài nguyên vô hạn. Phối hợp retry của HTTP client, task và scheduler để không nhân số attempts ngoài ý định.

## 9. Replay cần giữ gì?

| Thành phần | Lý do |
| --- | --- |
| Input snapshot/batches + source context | Biết dataset nào thật sự được đọc |
| Logic/schema/contract versions | Biết cách parse, key và metric có thay đổi không |
| Config an toàn + dependency/runtime versions | Hiểu tham số và hành vi runtime |
| As-of / interval / output release | Tránh dùng dữ liệu tương lai hoặc so khác scope |

Replay original input khác chạy cùng code trên source “latest”. Rerun transform có thể tái tạo kết quả; backfill có thể cố ý dùng logic mới để thay report cũ, nên phải ghi version và quyết định restatement.

## 10. Logs, config và environment

Logs dùng `run_id`, source/dataset, stage, batch/interval, committed rows và error class/context. Không log token/cursor nhạy cảm hoặc toàn payload có PII; state cần lưu riêng có quyền phù hợp.

```python
import logging

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)
logger.info("source=%s batch=%s committed_rows=%d", "orders", "B001", 3)
```

Output mặc định ra logging stream: `INFO source=orders batch=B001 committed_rows=3`. Con số chỉ đáng tin nếu nó được ghi sau bước xác nhận commit, không phải sau khi enqueue trong RAM.

Config gồm source/destination, scope, page/batch size, concurrency và retry budget; secrets qua cơ chế riêng. `venv` cô lập packages, còn declaration/lock và Python version giúp tái tạo runtime; scheduler và worker có thể dùng environments khác nhau.

## Đủ hiểu khi

- Phân biệt page cursor, watermark, committed checkpoint và serving release.
- Giải thích được ties, late update, delete và giới hạn của lookback.
- Nói được hệ thống làm gì tại từng crash boundary mà không mất/nhân data.
- Chỉ ra metadata cần giữ để replay một batch cùng hoặc khác logic version.

Tiếp: [04 · Case ingestion](04_ingestion_case.md). Nguồn behavior: [Logging](https://docs.python.org/3/library/logging.html) · [venv](https://docs.python.org/3/library/venv.html) · [Requests retry/timeouts](https://requests.readthedocs.io/en/latest/user/advanced/#timeouts).

Đọc sâu xuyên stages: [incremental/lookback/dedup/watermark](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) và [ingest → freshness → build → reconcile → publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md). Raw commit đủ không tự làm transform/serving mới; processing và release state cần theo dõi riêng.
