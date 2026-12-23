# ClickHouse · OLAP serving cho events và phân tích nhanh

ClickHouse là database SQL dạng cột cho OLAP, có bản open source và cloud. Nó phù hợp đọc nhiều rows để filter/aggregate, thường dùng cho event analytics và observability. Vị trí thường là tầng phân tích/phục vụ; không mặc định thay operational database, Kafka, raw lake hay toàn bộ warehouse. [What is ClickHouse?](https://clickhouse.com/docs/get-started/about/intro).

## Flow và input/output

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["API batches / event producers"] --> I["Collector / consumer"]
    I --> R["Durable raw / replay source"]
    I --> T["Validate types + keys + version"] --> C["ClickHouse detailed table"]
    C --> V["Query-time model / materialized views"] --> B["API analytics / BI"]
    R -.-> T
    O["Orchestration / lag / quality checks"] -.-> T
    O -.-> B
```

Kafka có thể làm nguồn trung gian khi cần durable event log và nhiều consumers; không bắt buộc cho batch Parquet/CSV ingestion. Chốt rõ consumer checkpoint được ghi lúc nào so với sink acknowledgement và replay có thể tạo trùng ở đâu.

| Mục | Cần mô tả trong project |
| --- | --- |
| Input | Event/batch, source ID, event time, ingestion time, schema version |
| Detailed table | Grain, dedup identity, version order, delete semantics |
| Aggregates | Cửa sổ thời gian, chiều nhóm, cách sửa kết quả khi late data/correction |
| Output | Metric/query API cùng freshness và correctness contract |
| Recovery | Nguồn replay, batch/offset đã commit, target bị ảnh hưởng |

## MergeTree không phải bảng PostgreSQL

`ORDER BY` quyết định thứ tự dữ liệu; sparse primary index giúp bỏ qua phần không cần scan. Primary key ở đây phục vụ truy vấn, không phải ràng buộc uniqueness kiểu OLTP. Chọn key theo filters thường dùng và grain; đo query plan/latency thay vì chỉ đếm số rows. [Choosing a primary key](https://clickhouse.com/docs/concepts/best-practices/choosing-a-primary-key).

`ReplacingMergeTree(version)` giữ version lớn nhất cho cùng sorting key khi merge. Background merge không diễn ra theo thời điểm đảm bảo; query thường vẫn có thể thấy nhiều versions. Khi contract đòi current state chính xác, cần query-time dedup như `FINAL` và xử lý deletion phù hợp, đồng thời đo chi phí. Đừng coi `OPTIMIZE FINAL` là nút sửa pipeline định kỳ. [ReplacingMergeTree](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/replacingmergetree).

## Materialized view: biết lúc nào nó chạy

Incremental materialized view xử lý block mới insert vào source và ghi kết quả sang target. Nó không tự chạy lại toàn bộ lịch sử khi source rows bị thay đổi hoặc dimension phía JOIN được cập nhật. Vì vậy dedup background trong detailed table không tự đảo ngược phần aggregate đã cộng trùng. Phân biệt với refreshable materialized view, vốn chạy query định kỳ trên dataset. [Incremental materialized views](https://clickhouse.com/docs/concepts/features/materialized-views/incremental-materialized-view).

## Case: events theo tenant, doanh thu thay đổi

Focus question: số checkout và doanh thu hiện tại theo tenant trong 5 phút gần nhất. Event grain là `(tenant_id, event_id)`; đồng thời xác định checkout nào là một order để không cộng cả retry event vào doanh thu.

1. Giữ event time và received time riêng; chuẩn hóa timezone và reject event thiếu ID/type.
2. Xác định nguồn append-only hay có corrections. Với append-only vẫn cần chiến lược idempotency khi consumer retry.
3. Với current-state order có version, dùng một cách query đã chốt để chọn latest version; xử lý cancelled/deleted theo contract.
4. Chỉ dùng insert-time aggregate cho dữ liệu có semantics phù hợp. Nếu order đã cộng 100 rồi sửa thành 80, cần correction delta có kiểm soát hoặc rebuild cửa sổ/nhóm bị ảnh hưởng.
5. Reconcile số event IDs duy nhất, current orders và tổng tiền với source; đo cả ingestion lag và query freshness.

Một record có version mới nhất nhưng parse lỗi phải được giữ/chặn theo policy; không để dashboard lùi về version cũ mà vẫn báo là current. Với late data vượt cửa sổ cần backfill/rebuild rõ phạm vi, không chỉ tăng capacity.

## Vận hành và lựa chọn

Theo dõi query latency, insert failures, parts/merges, lag và tài nguyên; dashboard nhanh vẫn có thể trả số sai. Batch inserts phù hợp và ordering keys tốt giúp giảm overhead; cấu hình resource cần benchmark dữ liệu đại diện. Không có cam kết RAM hay latency chung cho mọi project. [Insert strategy](https://clickhouse.com/docs/best-practices/selecting-an-insert-strategy).

Phù hợp khi serving analytics/event workloads đòi query thường xuyên, độ trễ thấp và đã hiểu update/aggregate semantics. Với học DE trên máy nhỏ, đọc và mô hình hóa vai trò trước, triển khai service khi case thực sự cần.

Đọc trước: [SQL](../../../01_Foundation/02_SQL/manual/README.md), [incremental](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md), [modeling](../../03_Data_Warehouse/manual/README.md). Streaming mở rộng: [Kafka](../../../04_Data_Processing/03_Kafka/manual/README.md), [Flink](../../../04_Data_Processing/06_Flink/manual/README.md).

Nguồn chính thức đối chiếu **08/12/2026**. Đây là kiến trúc tham khảo, không phải bằng chứng ClickHouse đã chạy trong project được liên kết.
