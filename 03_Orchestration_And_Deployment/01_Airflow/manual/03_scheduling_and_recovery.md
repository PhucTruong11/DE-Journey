# 03 · Data intervals, scheduling và recovery

Đầu vào: source availability, consumer freshness, DAG schedule và phạm vi dữ liệu cần xử lý.
Đầu ra: run scope, readiness policy, retry/backfill policy và giới hạn tải có thể giải thích.

## 1. Các đồng hồ của một pipeline

| Khái niệm | Ý nghĩa | Không đồng nhất với |
| --- | --- | --- |
| Business/event time | Sự kiện thuộc kỳ nghiệp vụ nào | Lúc loader nhận record |
| Source updated_at/sequence | Nguồn cho biết version/thứ tự sửa | Order date hoặc task start time |
| Loaded_at | Hệ thống đã tiếp nhận input lúc nào | Sự kiện xảy ra lúc đó |
| Data interval | Khoảng dữ liệu được timetable gán cho run | Thời gian task thực thi |
| Logical date | Nhãn thời gian logic của run | Source cursor hoặc thời gian thực thi |
| Actual execution time | Task/run thực sự chạy lúc nào | Kỳ dữ liệu của output |

Với lịch daily theo interval, run xử lý ngày 25 thường được schedule sau khi interval ngày 25 kết thúc.
`start_date` xác định mốc interval theo timetable; không có nghĩa tasks phải chạy ngay tại mốc đó.
Với scheduled interval runs, logical date thường biểu diễn đầu interval.
Manual/timetable khác cần đọc context thực tế; không suy interval chỉ từ logical date của manual trigger.
Asset-triggered runs trong Airflow 3 không có logical date/`ds` như scheduled interval runs; scope cần lấy từ events/manifest theo contract.
Nguồn cho context từng loại run: [Templates reference](https://airflow.apache.org/docs/apache-airflow/stable/templates-ref.html).
Nguồn: [DAG runs và data intervals](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html).

Timezone của nguồn, schedule và ngày nghiệp vụ cần mapping rõ.
Không lấy giờ UTC thực thi để suy business date của một run theo timezone khác.
Lịch theo ngày là calendar semantics; ở vùng có DST, không mặc định mọi interval ngày đều đúng 24 giờ thực.

## 2. Interval ánh xạ sang source scope thế nào?

Interval là contract điều phối; extraction logic phải xác định source query/window tương ứng.
Ví dụ báo cáo business ngày 25 không có nghĩa chỉ lấy records có order_date ngày 25.
Refund hôm nay cho đơn cũ có thể phải được capture bằng source change signal rồi cập nhật mart của ngày đơn đó.

| Cần làm | Scope đúng cần xác định |
| --- | --- |
| Nhận thay đổi nguồn | Cursor/sequence/window có ties, late updates và deletes policy |
| Build báo cáo kỳ | Business dates/keys và source as-of được chốt |
| Replay một run | Input versions đã dùng, không tự lấy latest khác |
| Backfill logic mới | Phạm vi lịch sử và dependencies bị tác động |

`run_id`, batch ID, source cursor và release ID có vai trò khác nhau.
Một attempt retry không nhất thiết tạo batch nghiệp vụ mới hoặc được phép advance cursor.

## 3. Readiness và sensors

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    O["Orders completeness signal"] --> R{"Readiness contract"}
    F["Refund source cutoff/coverage"] --> R
    R -->|đủ| L["Load fixed input scope"]
    R -->|chưa đủ| W["Wait / timeout / explicit partial policy"]
    L --> T["Transform candidate"] --> G["Quality gate"]
```

File xuất hiện là signal; cần biết file đã ghi xong và đủ expected inputs hay chưa.
Source task success cũng chưa bảo đảm business population đầy đủ nếu task không kiểm tra điều đó.

| Cơ chế chờ | Worker/capacity semantics | Điểm cần quyết định |
| --- | --- | --- |
| Sensor poke | Giữ worker slot trong lúc chờ | Timeout và chi phí slot |
| Sensor reschedule | Chỉ giữ slot lúc kiểm tra | Poll interval và độ trễ chấp nhận |
| Supported deferrable operator | Giao việc chờ cho triggerer, resume sau signal | Operator support, triggerer và pool policy |

Không phải mọi task/sensor tự hỗ trợ deferral.
Nguồn: [Sensors](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/sensors.html), [Deferrable operators](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/deferring.html).

`poke_interval` quyết định nhịp kiểm tra; `execution_timeout` giới hạn một lần execution.
Với sensor reschedule, `timeout` giới hạn tổng thời gian đợi từ lần execution đầu, không reset sau mỗi poke/retry.
`soft_fail` có thể biến timeout thành skipped; vì vậy cần kiểm tra downstream trigger rules trước khi dùng cho nguồn bắt buộc.
Ví dụ readiness chờ tối đa 90 phút là khác mỗi lần gọi API chỉ được chờ 30 giây.
Nguồn: [Task/sensor timeouts](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/tasks.html).

Deferrable operator trả worker slot trong lúc triggerer chờ; Python async task dùng I/O đồng thời trong task runtime là cơ chế khác.
Chọn cơ chế theo integration/version hỗ trợ và ý nghĩa công việc, không chỉ vì có keyword `async`.
Nguồn: [Task SDK: deferred và async tasks](https://airflow.apache.org/docs/task-sdk/stable/).

## 4. Retry không thay idempotency

Retry hợp với lỗi tạm thời: network timeout, source throttling hoặc external service tạm gián đoạn.
Invalid schema/amount hoặc metric contract sai thường cần sửa nguyên nhân; retry vô hạn không sửa được nghĩa dữ liệu.

| Trạng thái lỗi | Recovery cần thiết |
| --- | --- |
| Chưa ghi sink | Đọc lại input scope phù hợp; chưa advance load state |
| Sink đã ghi, task chưa báo success | Reconcile output/batch identity rồi no-op hoặc resume theo protocol |
| Transform fail | Giữ approved release; retry candidate từ input/version xác định |
| Quality fail | Hold candidate và xử lý source/logic, không publish chỉ vì retry hết |
| Publish outcome không chắc | Kiểm tra serving reference/commit trước khi lặp thao tác |

Input scope cố định và deterministic write/merge/replace protocol làm retry có thể lý giải.
Nguồn: [Airflow task best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html).

## 5. Catchup, task rerun và backfill

| Cơ chế | Nghĩa | Ranh giới |
| --- | --- | --- |
| Catchup | Scheduler tạo các scheduled intervals còn thiếu theo policy | Cần DAG xử lý interval độc lập; không tự chữa source history |
| Clear/rerun task | Đưa task instance vào khả năng chạy lại | Input/code version và downstream effects vẫn cần xác định |
| Backfill | Chủ đích tạo runs cho phạm vi lịch sử theo timetable | Date range, reprocessing behavior, ordering và capacity |
| Raw replay | Tính lại từ input đã giữ | Khác re-extract source có thể đã đổi |

Không giả định default catchup của mọi môi trường giống nhau; DAG/deployment cần thể hiện policy chủ đích.
Backfill hiện có lựa chọn reprocess theo run state và giới hạn active runs riêng; không chỉ là bật catchup.
Nguồn: [Backfill](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/backfill.html).

## 6. Concurrency để bảo vệ source và sink

| Giới hạn | Mục tiêu |
| --- | --- |
| DAG active runs/tasks | Kiểm soát chồng lấp runs và sức tải workflow |
| Pool/task slots | Giới hạn nhóm tasks dùng chung source/service |
| Backfill concurrency | Giữ historical work không lấn toàn bộ năng lực phục vụ |
| External engine capacity | Giới hạn warehouse/Spark/API jobs ở nơi thực thi |
| Sink locking/version policy | Ngăn writers đè cùng partition/release ngoài ý muốn |

Pool bảo vệ tài nguyên chung; nó không tự tạo transaction hoặc data lock ở sink.
Hai runs cùng sửa một business partition cần concurrency/state policy ngay cả khi task graph từng run đúng.
Nguồn: [Pools](https://airflow.apache.org/docs/apache-airflow/stable/administration-and-deployment/pools.html).

## 7. Run status và publication

Airflow xác định DAG-run outcome từ task states và graph/trigger rules, không từ việc metric có đúng nghĩa.
Một cleanup leaf có trigger rule chạy bất kể upstream có thể làm run outcome gây hiểu nhầm nếu thiết kế không rõ.
Quality/publish gate cần là điều kiện thật của luồng phục vụ, không chỉ một log warning.
Run success, source completeness, release published và freshness là các trạng thái cần quan sát riêng.

## Ranh giới hiểu đúng

Run của ngày nào, data thuộc kỳ nào và source version nào được dùng là ba câu hỏi khác nhau.
Recovery có nghĩa khi chỉ ra được input scope, side effects, affected outputs và serving release.
Các semantics trên đối chiếu Airflow 3.x ngày **27/10/2026**; timetable/API cụ thể phụ thuộc phiên bản.
Tiếp: [04 · Assets và event scheduling](04_assets_and_event_scheduling.md), sau đó [05 · Case sales ELT](05_elt_case.md).
