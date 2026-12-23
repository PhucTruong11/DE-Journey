# 04 · Assets, events và điều phối theo dữ liệu

Đầu vào: một thay đổi dữ liệu đã commit, danh tính asset và metadata về phạm vi thay đổi.
Đầu ra: consumer workflow được kích hoạt với input scope kiểm chứng được, thay vì chỉ dựa vào một giờ hẹn.

## 1. DAG trả lời “làm gì”, asset trả lời “dữ liệu nào”

| Đối tượng | Ví dụ | Vai trò trong sales ELT |
| --- | --- | --- |
| DAG/task | `ingest_orders` / `commit_raw` | Công việc tạo hoặc sử dụng dữ liệu |
| Asset | `s3://sales-raw/orders/manifest` | Danh tính logical của một đầu vào/đầu ra |
| Asset event | Orders có batch mới | Signal rằng asset được producer cập nhật |
| Data payload | Raw files/tables thật | Nội dung cần đọc/kiểm tra ở storage |
| Manifest/ledger | Batch, snapshot, cutoff, completeness | Chứng cứ chọn đúng version/phạm vi |

Airflow 3 dùng tên **Asset** cho khái niệm trước đây thường gặp dưới tên Dataset.
Asset URI là identity để Airflow kết nối producer–consumer; khai báo URI không tự đọc storage hoặc kiểm tra bảng.
URI phân biệt hoa/thường; asset `extra` không tạo identity mới.
`outlets` khai báo outputs có thể phát event, `inlets` khai báo inputs và giúp đọc event history.
Asset metadata mô tả entity; event metadata mô tả lần cập nhật cụ thể.
URI/metadata không chứa credentials hay dữ liệu nhạy cảm.
Nguồn: [Asset definitions](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/assets.html).

Trong case này, giữ identity ổn định `orders/manifest`; event trỏ tới manifest M25 có phiên bản.
Không suy rằng asset tên `orders_complete` đã thực sự complete nếu producer chưa thực hiện coverage checks.

| Cấu hình | Nghĩa cụ thể |
| --- | --- |
| Task `outlets=[orders_raw]` | Producer công bố quan hệ output và phát update theo completion semantics |
| Task `inlets=[orders_raw]` | Consumer khai báo input/event-history access; khai báo này riêng nó không tạo lịch cho DAG |
| DAG `schedule=[orders_raw]` | DAG đăng ký chạy theo updates của asset |

Decorator `@asset` là cách biểu đạt gọn một asset cùng DAG/task sản xuất nó; nó không biến dữ liệu thành compute engine riêng.
Ví dụ tích hợp và alias ở [Task SDK assets](https://airflow.apache.org/docs/task-sdk/stable/examples.html).

## 2. Producer phát event khi nào?

Task producer có `outlets` phát update khi task hoàn thành success; fail/skipped không tạo update theo cơ chế đó.
Vì vậy đặt outlet ở bước “submit external job” sẽ phát signal quá sớm nếu job chưa được đợi và xác nhận.
Nguồn: [Asset-aware scheduling](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/asset-scheduling.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Read fixed source scope"] --> W["Write raw batch"] --> C["Commit + verify manifest"]
    C --> E["Producer success + asset event"]
    E -. "schedule signal" .-> D["Consumer DAG"]
    C --> R["Durable raw + ledger"]
    R --> D
    D --> V["Resolve input versions + validate coverage"] --> T["Transform candidate"]
```

Signal nằm ở control plane; consumer đọc payload qua durable reference và quyền riêng.
Nếu raw commit thành công nhưng worker chết trước khi Airflow ghi nhận success, dữ liệu có thể tồn tại mà event chưa xuất hiện.
Retry cần reconcile batch đã commit rồi hoàn thành producer; thiết kế ledger cho phép tìm missing signals.
Ngược lại, nhận event hai lần không được nhân dữ liệu hoặc tạo hai release không kiểm soát.
Đây là yêu cầu ingestion/publication protocol của case, không phải bảo đảm exactly-once tự có từ Asset.

## 3. Time schedule, asset schedule và kết hợp

| Cơ chế | Dùng khi | Còn phải quyết định |
| --- | --- | --- |
| Time/interval schedule | Báo cáo theo kỳ, có cadence rõ | Source nào đã sẵn sàng cho kỳ đó? |
| Asset schedule | Producer hoàn tất lúc không cố định | Event tương ứng input/version nào? |
| Kết hợp lịch và asset | Vừa cần cadence vừa cần phản ứng thay đổi | Hai kiểu run có contract riêng ra sao? |

`AssetOrTimeSchedule` kết hợp trigger thời gian **hoặc** asset; không tự biến giờ hẹn thành điều kiện “đã đủ mọi nguồn”.
Nguồn: [AssetOrTimeSchedule](https://airflow.apache.org/docs/apache-airflow/stable/_api/airflow/timetables/assets/index.html).

Với ordinary asset scheduling, `schedule=[orders, refunds]` chờ mỗi asset có update kể từ consumer run trước.
Expression `orders & refunds` biểu đạt AND; `orders | refunds` biểu đạt OR.
Nhiều updates có thể được gom trước khi consumer chạy; không giả định mỗi event luôn tạo một run riêng.
Nguồn: [Scheduling expressions và multiple assets](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/asset-scheduling.html).

**Case cần tránh:** orders event phủ ngày 25, refunds event phủ ngày 24.
Ordinary AND cho biết cả hai assets có update, không tự chứng minh cùng ngày/cutoff hoặc đủ expected shops.
Consumer cần đọc metadata/ledger, chọn compatible snapshots, rồi quyết định wait/hold/build.
Nếu refunds không phát sinh thay đổi, phải định nghĩa producer có phát “coverage complete, zero changes” hay không; im lặng không xác định được đã đủ dữ liệu.

## 4. Asset event không thay data contract

Một event sales tham chiếu có thể chứa các metadata nhỏ sau; payload và toàn bộ manifest vẫn nằm ở storage.

```json
{
  "batch_id": "orders-b25",
  "manifest_uri": "s3://sales-raw/manifests/orders-b25.json",
  "source_cutoff": "2026-10-26T23:00:00Z",
  "coverage_id": "shop-set-v3",
  "schema_version": "orders-v2",
  "complete": true
}
```

Đây là **contract đề xuất cho case**, không phải các fields bắt buộc có sẵn của Airflow.
`complete: true` chỉ có giá trị khi producer kiểm tra population/coverage đã thỏa thuận.
Timestamp event là thời gian signal được phát, không nhất thiết là business date, source cutoff hoặc commit time.
Consumer dùng batch/manifest ID để đọc input cố định và đối soát ledger; không lấy `latest` một lần nữa ở mỗi task.

`triggering_asset_events` cho biết các events kích hoạt asset-scheduled run; `inlet_events` truy cập event history của inlets.
Có thể có nhiều events cho một asset, nên lấy “event đầu tiên” chỉ hợp với contract rất cụ thể.
Asset-triggered DAGs trong Airflow 3 không cung cấp logical date/`ds` như interval-based runs; dùng context và input scope thật của event.
Nguồn: [Execution context và templates](https://airflow.apache.org/docs/apache-airflow/stable/templates-ref.html).

## 5. Partition-aware assets: học sau ordinary scheduling

Airflow 3.2 bổ sung partitioned asset events; Airflow 3.3 mở rộng partition mappers và wait policies.
Các cơ chế này giúp map hourly inputs sang daily output, fan-out về nhiều partitions hoặc chờ số lượng đầu vào xác định.
Partitioned events dành cho partition-aware downstream; không giả định consumer ordinary asset schedule xử lý chúng giống unpartitioned events.
Nguồn: [Asset partitions](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/assets.html), [Airflow 3.3 release notes](https://airflow.apache.org/docs/apache-airflow/stable/release_notes.html).

Với hệ thống hỗ trợ phiên bản đó, cần xác định key như `business_date × shop`, mapping theo timezone và chính sách đủ partitions.
Partition-aware readiness giúp biểu đạt dependency rõ hơn; nó vẫn cần producer phát đúng key, quality checks và replay protocol.
Không mặc định một partition key tự bảo đảm record count, metric correctness hay snapshot consistency.
Đây là phần học thêm theo platform/version thực tế, không cần đọc toàn bộ mapper API trước khi hiểu DAG/task và ordinary asset events.

## 6. Signal từ bên ngoài Airflow

External system có thể đẩy asset event qua REST API; cấu hình khác dùng `AssetWatcher` để theo dõi event source.
Watcher cần event-compatible trigger (`BaseEventTrigger`), tránh trigger chỉ kiểm một trạng thái luôn đúng rồi kích hoạt lặp.
Nguồn: [Event-driven scheduling](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/event-scheduling.html).

Ví dụ nhận message “manifest M25 committed” hợp với một workflow batch cần phản ứng sớm.
Đừng biến mỗi Kafka row thành một DAG run; streaming engine xử lý record stream, Airflow điều phối công việc ở boundary phù hợp.
Signal arrival cần auth, deduplication/reconciliation và capacity policy theo integration được chọn.
AssetAlias hữu ích khi concrete output identity chỉ biết lúc runtime; học sau khi đã có naming/ownership contract ổn định.

## 7. Asset graph, DAG graph và dbt graph

| Graph | Nodes/edges chính | Trả lời tốt |
| --- | --- | --- |
| Airflow task graph | Tasks và declared dependencies; mỗi run có task instances/mapping tương ứng | Bước nào được phép chạy sau bước nào? |
| Asset graph | Data assets và producer/consumer relationships | Workflow nào cập nhật/sử dụng dữ liệu này? |
| dbt resource graph | Sources, models, snapshots, tests và references | Transformation nào phụ thuộc relation nào? |

Một Airflow task có thể chạy cả dbt graph và công bố một asset `approved_daily_sales` sau gate/publish.
Không bắt buộc một model dbt bằng một task Airflow hoặc một asset được schedule riêng.
Nếu chỉ khai báo asset ở đầu/cuối invocation, lineage ở mức model cần lấy từ dbt artifacts/integration phù hợp.
Chọn granularity theo consumer/recovery contracts và nhu cầu quan sát, tránh số lượng nodes tăng mà nghĩa dữ liệu vẫn mơ hồ.

Tiếp: [05 · Case sales ELT](05_elt_case.md).
Đối chiếu **27/10/2026**, tài liệu stable Airflow 3.x; partitioning và APIs cụ thể phụ thuộc minor version.
