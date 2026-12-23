# Apache Flink · stateful stream processing

**Vận hành** · [Kafka → Flink và kết quả đến muộn](01_trade_window_recovery.md)

**Vai trò:** engine xử lý computations có state trên bounded/unbounded streams. Học sau [Kafka/events](../../03_Kafka/manual/README.md), [event time/watermark/checkpoint](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md) và grain/key của case.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Events/source positions + schema/key/time contract | Stateful transforms, event-time operations, checkpoint/recovery theo cấu hình | Results/changelog/sink writes cùng progress và recovery evidence |

## 1. Broker, processor và sink

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    P["Producers / CDC"] --> K["Kafka / compatible broker"]
    K --> F["Flink operators: parse / key / state / windows"]
    F --> S["Sink: table / topic / serving store"]
    F <--> ST["Managed state"]
    F -. "state + source positions" .-> CP["Durable checkpoints"]
    F --> L["Late / rejected events + context"]
```

Broker giữ và phân phối events; Flink thực hiện computation; sink lưu/phục vụ kết quả. Flink không thay source contract hay storage retention. Một raw archive có thể chạy ở nhánh ingestion riêng; stream transform trước analytical destination cần mô tả đúng vị trí T.

## 2. Runtime và các concept cốt lõi

| Concept | Ý nghĩa | Câu hỏi vận hành |
| --- | --- | --- |
| JobManager | Điều phối execution và recovery theo deployment | Job fail/restart ở boundary nào? |
| TaskManagers/subtasks | Thực thi operators và xử lý partitions công việc | Parallelism/resource skew nằm đâu? |
| Keyed state | State gắn với key đã phân phối | Key là customer/order hay event ID? |
| Operator state | State thuộc operator theo semantics hỗ trợ | Rescale/restore tương thích không? |
| State backend/storage | Cách state được giữ/quản lý, khác checkpoint storage | Working state và recovery snapshot nằm đâu? |
| Backpressure | Downstream chậm làm upstream bị hạn chế | Source lag tăng vì compute hay sink? |

Không lấy “có state” làm bằng chứng state đúng. State TTL/cleanup là policy giữ dữ liệu, không thay business window hoặc nguồn lịch sử. [Flink architecture](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/flink-architecture/), [stateful processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/).

## 3. Event time, processing time và watermark

| Đồng hồ/policy | Dùng cho | Bẫy |
| --- | --- | --- |
| Event time | Thời điểm nghiệp vụ trong payload | Clock/format nguồn sai làm phân window sai |
| Processing time | Thời điểm operator xử lý | Replay không giữ nguyên latency/order như lần đầu |
| Watermark | Biểu đạt event-time progress theo strategy | Không phải chứng nhận mọi event cũ đã tới |
| Allowed lateness/late handling | Quyết định cập nhật/drop/side output theo operation | API/window semantics không giống nhau ở mọi mode |
| Idle partition handling | Tránh input im lặng chặn progress theo cấu hình | Đánh dấu idle quá sớm có thể ảnh hưởng late-data policy |

Chọn window size, slide, watermark strategy và late correction theo consumer contract. Một kết quả window có thể cần updates/retractions; sink append-only không tự hiểu đó là cùng một kết quả được sửa. [Time/event-time concepts](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/).

## 4. Exactly-once có điều kiện

Checkpoint lưu consistent state/progress để replay và recovery theo semantics của job. End-to-end exactly-once cần source replay được và sink transactional/idempotent cùng connector/protocol hỗ trợ; external API side effect không tự rollback theo checkpoint.

| Boundary | Cần chứng minh |
| --- | --- |
| Source | Positions còn trong retention và có thể rewind |
| Operator state | Checkpoints hoàn tất, schema/operator identity restore tương thích |
| Sink | Commit/idempotency phối hợp với recovery; duplicate effect được chặn |
| Business identity | Hai deliveries cùng event được phân biệt với hai events thật |
| Publication | Consumer nhìn kết quả theo contract, không chỉ job RUNNING |

Nguồn: [Fault tolerance](https://nightlies.apache.org/flink/flink-docs-stable/docs/learn-flink/fault_tolerance/). Exactly-once processing không tự loại mọi business duplicate từ source nếu chúng mang identities khác nhau hoặc không có rule dedup.

Checkpoint dùng cho recovery vận hành; savepoint là state snapshot chủ động thường phục vụ upgrade/migration. Khả năng restore khi đổi topology/state/types phụ thuộc compatibility; không xóa state để “hết lỗi” rồi coi output vẫn đúng.

## 5. Case: phát hiện shipment trễ

Question: shipments đã qua promised_at nào chưa delivered hoặc delivered muộn? Key là shipment ID trong tenant; event ID/source version và event_time riêng. Overdue chưa giao vẫn thuộc denominator phù hợp, không chỉ tính các shipment đã delivered.

1. Nhận status events, validate required IDs/time/schema và giữ rejected context.
2. Resolve duplicate/version theo source contract; late arrival không mặc định là version mới nhất.
3. Giữ shipment lifecycle/promise state, timers hoặc windows theo design.
4. Phát kết quả/upsert theo shipment và output version; sink xử lý retries.
5. Đo source lag, watermark progress, rejected/late events, checkpoints và product freshness.

Ví dụ delivered event nhận ngày 8 nhưng event_time ngày 7: sửa trạng thái/as-of theo policy, không đếm thành một shipment mới ngày8. Ngoài late-data policy cần archive/reconciliation/backfill nếu metric phải được sửa lịch sử.

## 6. Latency, throughput và chọn engine

Flink có thể phục vụ low-latency workloads, nhưng không có guarantee “mọi event vài milliseconds” hoặc một ngưỡng events/second chung. End-to-end latency còn do source batching, network, state size, key skew, checkpoint và sink commit.

| Requirement | Lựa chọn nên cân nhắc |
| --- | --- |
| Batch daily đủ freshness | SQL/dbt hoặc Spark batch có thể đơn giản hơn |
| Streaming đã chạy tốt trong platform hiện có | Đánh giá engine hiện tại trước khi thêm Flink |
| Stateful event-time/timers/continuous updates cần kiểm soát | Flink là nhánh đáng học/đánh giá bằng workload thực |
| Chỉ gửi vài alert từ nguồn nhỏ | Consumer đơn giản có thể đủ nếu recovery/identity được giải quyết |

Flink không chỉ là “bản enterprise” của một Python detector. Đổi engine là đổi runtime/state/recovery cần migration; requirements quyết định, không một con số máy móc.

## 7. Đủ hiểu khi

Vẽ được source → operator state → checkpoint → sink, nêu late-event policy và source/sink conditions của guarantee. Đọc [Spark streaming](../../02_Spark/manual/03_reliability_performance_streaming.md) để so abstractions; [Iceberg](../../../02_Data_Storage/05_Iceberg/manual/README.md) khi cần lakehouse sink tương thích.

Đối chiếu nguồn chính thức **08/12/2026**. Case là thiết kế học; chưa chạy Flink/broker/sink, chưa đo latency/throughput hoặc xác nhận connector/version cho một deployment.
