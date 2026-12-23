# 03 · Spark: reliability, performance và streaming theo requirement

Input/output đúng và reproducibility phải được giải quyết cùng execution. Một job kết thúc không bảo đảm source đầy đủ, JOIN đúng hoặc consumer đang đọc một release hoàn tất.

## 1. Input, task retry và sink commit

| Ranh giới | Quyết định phải chốt | Nếu bỏ qua |
| --- | --- | --- |
| Input scope | Snapshot/batch/table version, schema, logic version | Rerun dùng dữ liệu khác, khó đối soát |
| Source state | Business key/version, deletes, late updates | Record cũ ghi đè mới hoặc mất chỉnh sửa |
| Task side effect | Idempotent write hoặc giao thức commit của sink | Retry/speculative work có thể lặp external effect |
| Dataset visibility | Candidate hoàn tất, quality gate, release pointer/table transaction phù hợp | Consumer đọc thiếu files/partitions hoặc metrics chưa đạt |
| Recovery | Replay raw, affected scope, checkpoint và retained history | Chạy lại quá rộng, thiếu lịch sử hoặc mất state |

Không mặc định một action write tương đương một release atomic gồm nhiều bảng. Table format/connector/runtime quyết định commit ở table boundary; release cross-table cần thiết kế thêm.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Bounded raw / table version"] --> C["Compute candidate"]
    C --> W["Sink commit theo connector"] --> Q{"Quality + coverage"}
    Q -->|pass| P["Publish approved version"]
    Q -->|fail| H["Hold + diagnose"]
    H --> B["Replay / affected backfill"] --> C
    M["Input / logic / run / output metadata"] -.-> C
    M -.-> P
```

Ví dụ refund muộn: không chỉ load một refund row rồi append thêm daily net sales. Cần tìm line/order/ngày bị ảnh hưởng và áp lại trạng thái mart theo time attribution đã chốt.

## 2. Tối ưu theo nguyên nhân

| Dấu hiệu | Điều cần kiểm tra trước | Lựa chọn có thể cân nhắc |
| --- | --- | --- |
| Scan lớn, ít output | Files/columns được đọc, filters, partition pruning | Giảm phạm vi/cột; layout phù hợp |
| Shuffle lớn | Grain, JOIN strategy, group keys và stats | Aggregate trước JOIN khi đúng nghiệp vụ; strategy phù hợp |
| Vài tasks chạy rất lâu | Key/partition skew, input và task metrics | Phân bố keys, skew handling, thay thiết kế group |
| Memory pressure/spill | Partition/group quá lớn, cache, broadcast side | Giảm tập/cột, điều chỉnh partitioning hoặc strategy theo bằng chứng |
| Ghi nhiều tiny files | Số output partitions, frequency, table maintenance | Write layout/compaction phù hợp consumer |
| Job lặp cùng compute | Nhiều actions, input/lineage dài, reuse pattern | Cache/materialize khi lợi ích đủ và giải phóng đúng lúc |

Broadcast một relation nhỏ có thể tránh trao đổi phía lớn trong JOIN phù hợp, nhưng phải biết kích thước và memory. AQE có thể điều chỉnh kế hoạch theo runtime statistics trong các trường hợp hỗ trợ; nó không chữa metric sai hoặc mọi loại skew. [Performance tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html).

Cache không thay raw archive hoặc checkpoint recovery. Một intermediate chỉ dùng một lần chưa chắc nên cache; memory dành cho cache cũng có cơ hội chi phí.

## 3. Batch trước, streaming khi freshness cần

Batch xử lý một phạm vi hữu hạn; streaming biểu đạt computation trên input tiếp tục tới. Structured Streaming dùng DataFrame/SQL abstractions với source/state/sink semantics phù hợp. Mode/runtime quyết định latency và recovery behavior, không suy từ tên “real-time”. [Structured Streaming overview](https://spark.apache.org/docs/latest/streaming/index.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    K["Kafka records hoặc file arrival"] --> R["Raw ingestion nếu architecture yêu cầu"]
    R --> P["Streaming query"]
    P <--> S["State / windows / event-time policy"]
    P --> T["Sink / serving tables"]
    C["Checkpoint + source positions"] -.-> P
    T -. "commit/recovery protocol" .-> C
```

Sơ đồ chỉ trách nhiệm, không khẳng định sink commit và checkpoint cùng transaction. Trong flow có raw trước transform, cần phân biệt checkpoint của raw ingestion và checkpoint của downstream computation.

## 4. Event time, watermark và state

| Concept | Ý nghĩa trong case |
| --- | --- |
| Event time | Lúc event xảy ra; khác lúc processor nhận/chạy |
| Window | Nhóm events theo rule thời gian; ảnh hưởng grain kết quả |
| Watermark | Chính sách tiến triển event time và state/late-data behavior theo operation; không phải chứng nhận mọi event cũ đã tới |
| State | Thông tin query giữ để cập nhật kết quả theo keys/windows |
| Checkpoint | Metadata/state để query phục hồi trong giới hạn source retention và compatibility |
| Output mode/sink | Kết quả là append/update/complete theo query hỗ trợ và consumer/sink semantics |

Window aggregate về sự kiện mới khác current-state upsert của đơn cũ. Đừng dùng một watermark/lookback tùy ý rồi tuyên bố bắt được mọi correction lịch sử; phải biết contract và có đường reconciliation/backfill cho phần ngoài policy.

So sánh rõ source high-water mark, committed ingestion checkpoint, lookback và event-time watermark tại [09 · Incremental/state/late data](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md). Một record có event time cũ nhưng source version mới vẫn có thể là update cần apply vào business state; không lấy watermark của window aggregate làm luật drop chung cho mọi order correction.

## 5. Một failure path cụ thể

Consumer đã xử lý events tới một vị trí nhưng sink lỗi khi ghi. Phục hồi cần biết records nào có thể đọc lại và writes nào đã được sink chấp nhận. Nếu replay có thể lặp, sink phải xử lý idempotency/key/version theo contract. Một external API call trong callback không tự được rollback theo state của Spark.

Khi đổi query/state schema/runtime, khả năng dùng lại checkpoint có giới hạn. Không xóa checkpoint để “hết lỗi” mà chưa hiểu source retention, output đã công bố và kế hoạch rebuild. [Streaming DataFrame APIs và recovery](https://spark.apache.org/docs/latest/streaming/apis-on-dataframes-and-datasets.html).

## Đủ hiểu khi

Bạn phân biệt bottleneck về data semantics, compute, source và sink; nêu recovery scope cho late update; hiểu state/checkpoint khác raw evidence và biết guarantee nào chỉ đúng trong phạm vi cụ thể.

Tiếp: [04 · Case sales và lựa chọn thiết kế](04_sales_case_and_design_choices.md). Mục tiêu là hiểu quyết định, không ghi nhớ toàn bộ tuning flags. Nguồn đối chiếu **26/10/2026**.
