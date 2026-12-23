# Kafka · event log, transport và replay

**Vận hành** · [Kafka → Flink và kết quả đến muộn](../../06_Flink/manual/01_trade_window_recovery.md)

Kafka là nền tảng event streaming. Trong sơ đồ này, **Kafka broker** giữ/phân phối records; consumer hoặc processing engine áp business logic. Kafka Streams là thư viện xử lý riêng trong ecosystem. [Kafka introduction](https://kafka.apache.org/intro/).

## Vai trò và input/output

| Mục | Cần hiểu |
| --- | --- |
| Input | Events/change records có key, payload/schema, timestamp và producer context |
| Output | Records theo topic/partition/offset cho consumers đọc trong retention |
| Stage | Transport/buffering sau producer/change capture, trước sink/processor |
| Case phù hợp | Nhiều consumers, tách producer/consumer, buffering, replay, event-driven workloads |
| Contract | Key/ordering scope, schema, retention, delivery, lag, sink policy |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    DB["Source DB"] --> CDC["CDC connector nếu cần"]
    APP["Application events"] --> P["Producer"]
    CDC --> K["Kafka topics / partitions / offsets"]
    P --> K
    K --> S["Sink connector -> raw storage"] --> T["ELT clean + model"]
    K --> C["Consumer / processing engine"] --> V["Serving sink"]
    M["Schema / lag / retention / access"] -.-> K
```

CDC không bắt buộc đi qua Kafka. CSV/API batch không bắt buộc có broker. Retention của log không thay raw archive dài hạn khi yêu cầu lưu bằng chứng dài hơn thời gian log được giữ.

## Những phần cần học

| Concept | Cách dùng / điểm dễ sai |
| --- | --- |
| Topic / partition / key | Chọn key theo entity cần ordering; không có mặc định global ordering |
| Offset | Vị trí trong partition, không phải event ID hoặc business version |
| Consumer group | Chia partitions giữa consumers trong group; groups đọc độc lập |
| Retention / compaction | Chốt khả năng replay; compaction khác lưu mọi event vĩnh viễn |
| Delivery / ack | Xét producer/processor/sink; retry cần phối hợp chống duplicate |
| Schema / poison record | Compatibility, version payload và policy lỗi |
| Lag / backpressure | Consumer chậm hoặc sink nghẽn; process còn chạy chưa nghĩa freshness đạt |

## Cách dùng trong case order events

1. Chốt event là thay đổi đơn hay giao dịch bất biến, với event ID, order ID, event time và source version.
2. Chọn key/partitioning theo scope cần giữ thứ tự.
3. Producer phát events; broker lưu theo retention.
4. Một consumer ghi raw để phân tích; consumer khác phục vụ vận hành nếu cần.
5. Processor/sink dùng business key/version để dedup hoặc upsert.
6. Commit offset/checkpoint theo sink protocol; đo lag, failed records và freshness tới consumer cuối.

Event tới sau chưa chắc có source version mới hơn. Cần áp current-state theo contract, rồi tính lại mart bị ảnh hưởng. Không gọi toàn hệ thống exactly-once chỉ vì bật một tính năng producer; phải xác định phạm vi guarantee.

Hiểu đường đi record và recovery trước. Deep broker administration, custom partitioners và đa vùng học theo nhu cầu vận hành.

Theo dõi [CDC qua năm offset](01_cdc_and_replay.md) để hiểu khi nào nên lưu dấu xóa, khi nào phải dựng lại snapshot.

Đọc kèm: [Python ingestion](../../../01_Foundation/01_Python/manual/01_python_for_elt.md), [Spark](../../02_Spark/manual/README.md), [raw và state](../../00_ELT_Flow/manual/03_extract_load_raw.md).

Nguồn đối chiếu **26/10/2026**: [introduction](https://kafka.apache.org/intro/), [thiết kế Kafka 4.1](https://kafka.apache.org/41/design/design/), [Debezium architecture](https://debezium.io/documentation/reference/stable/architecture.html). Xác minh broker/client/connector compatibility theo deployment.
