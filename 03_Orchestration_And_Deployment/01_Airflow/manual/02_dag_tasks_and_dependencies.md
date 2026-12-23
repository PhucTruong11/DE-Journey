# 02 · DAG, tasks và điều kiện thực thi

Đầu vào: các bước ELT, side effects, dependencies và phạm vi dữ liệu của một run.
Đầu ra: một graph giải thích được task nào chạy, chờ, skip hoặc fail; dữ liệu nào đã được chấp nhận.

## 1. Đọc một DAG theo ba lớp

| Lớp | Câu cần trả lời | Ví dụ sales ELT |
| --- | --- | --- |
| Definition | Có những công việc và dependencies nào? | Load → dbt build → reconcile → publish |
| Run | Lần điều phối này dùng input scope nào? | Raw manifest M25, logic v7, candidate C25 |
| Task instance/attempt | Bước nào đang chạy hoặc được thử lại? | Reconcile của run R25, attempt 2 |

Một DAG là graph có hướng, không có chu trình; tên DAG trong Airflow còn bao gồm schedule và execution policies.
Dependency trong cùng run không tự tạo dependency với task của run hôm trước.
`depends_on_past` là một ràng buộc riêng giữa các instances của cùng task; chỉ dùng khi xử lý thực sự cần trạng thái run trước.
Không dùng nó để che việc thiếu source cursor hoặc dependency dữ liệu.

## 2. TaskFlow, Operator, Hook và Provider liên hệ thế nào?

| Thành phần | Vai trò | Khi dùng trong pipeline |
| --- | --- | --- |
| TaskFlow `@task` | Đóng gói Python callable thành task | Chọn manifest, kiểm tra contract, gọi ingestion logic |
| Operator | Mẫu task có execution lifecycle và tham số | Gọi SQL, submit/wait platform job hoặc chạy container |
| Sensor | Task chuyên đợi một điều kiện | Đợi manifest complete hoặc external completion |
| Hook | Client/kết nối được task sử dụng | Lấy connection rồi giao tiếp với DB/API |
| Provider package | Phân phối integrations theo hệ thống | Operators/hooks/sensors cho warehouse/cloud cụ thể |

TaskFlow gọi hàm đã decorate lúc dựng graph để tạo task/reference, không chạy ngay thân hàm nghiệp vụ.
Kết quả trả về thường được đưa qua XCom; truyền `XComArg` làm input giúp suy dependency.
Vì vậy `build(load())` vẫn là hai task instances với runtime và serialization boundary riêng.
Nguồn: [TaskFlow](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/taskflow.html), [Operators](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/operators.html).

Cho ví dụ này, loader nên trả `manifest_uri` và `batch_id`; dbt task đọc raw tại target.
Nếu loader trả hàng triệu rows, sự tiện lợi của lời gọi hàm làm mờ chi phí serialization/storage và quyền truy cập.
Phiên bản provider, auth method và khả năng deferrable phải tương thích môi trường thực thi.

## 3. State giúp phân biệt đang chờ ở đâu

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    N["Chưa đủ dependencies"] --> S["scheduled"] --> Q["queued"] --> R["running"]
    R --> OK["success"]
    R --> RT["up_for_retry"] --> S
    R --> F["failed"]
    R --> D["deferred: triggerer chờ"] --> S
```

Đây là các nhánh phổ biến, không phải toàn bộ state machine.
`scheduled` khác `queued`: task đã đủ dependencies chưa có nghĩa worker đã nhận chạy.
`skipped` là quyết định không thực hiện bước; `upstream_failed` cho biết điều kiện upstream cần thiết đã thất bại.
`deferred` là chờ theo cơ chế deferral; nó không có nghĩa task đã hoàn thành.
Nguồn: [Task instances và states](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/tasks.html).

Trong case sales, load success nhưng transform queued là vấn đề điều phối/capacity cần quan sát.
Transform running lâu trong warehouse cần external job ID để xem job đó, thay vì suy mọi độ trễ đều ở scheduler.

## 4. Branching và trigger rules thay đổi đường đi

Branch chọn một hoặc nhiều downstream paths; các nhánh không được chọn có thể bị skip.
Một join sau các nhánh cần rule phù hợp, vì mặc định `all_success` yêu cầu tất cả direct upstream success.

| Rule thường cần hiểu | Điều kiện chính | Case phù hợp |
| --- | --- | --- |
| `all_success` | Mọi direct upstream success | Publish chỉ khi build và reconcile đều đạt |
| `none_failed_min_one_success` | Không upstream nào fail/upstream_failed, có ít nhất một success | Gộp các nhánh hợp lệ sau branching |
| `all_done` | Mọi direct upstream đã kết thúc | Ghi audit/cleanup có kiểm soát, không coi là quality gate |
| `one_failed` | Có upstream fail/upstream_failed | Đường xử lý sự cố; không mặc định đợi mọi nhánh xong |

TaskGroup gom graph trong UI; các tasks vẫn thuộc DAG gốc, không tạo transaction hay một đơn vị retry nguyên khối.
Nguồn cho rules, branching và grouping: [DAG control flow](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    B{"Có changes?"} --> C["Build changed candidate"]
    B --> N["Record no-change decision"]
    C --> G["Business gate"] --> P["Publish candidate"]
    P --> J["Record outcome: none_failed_min_one_success"]
    N --> J
```

Trong thiết kế này, nhánh no-change không đi qua publish; chỉ có audit chung ở điểm gộp.
Đặt `all_done` ở publish sẽ cho phép chạy cả khi gate fail, trừ khi bản thân publish lại kiểm tra approval.
Quality gate cần là dependency thật; một log warning hoặc callback không đủ để chặn luồng công bố.

## 5. Dynamic task mapping: fan-out ở runtime

Ví dụ source có 12 manifests theo shop, task upstream đọc ledger rồi trả danh sách references nhỏ.
`expand()` tạo mapped task instances theo từng item lúc runtime; `partial()` giữ tham số chung như connection ID.
`map_index` phân biệt instances của cùng mapped task.
Mapping từ output task cần list/dict mà XCom backend hỗ trợ; số phần tử và concurrency phải được giới hạn.
Empty input có thể khiến mapped task bị skip, nên downstream rule và nghĩa “không có dữ liệu” cần rõ.
Nguồn: [Dynamic task mapping](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/dynamic-task-mapping.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    M["Resolve complete manifest refs"] --> A["Load shop A"]
    M --> B["Load shop B"]
    M --> C["Load shop C"]
    A --> V["Validate required coverage"]
    B --> V
    C --> V
    V --> T["Build candidate"]
```

Mapping phù hợp danh sách batches/partitions có ý nghĩa recovery riêng.
Không tạo một task cho mỗi row sales; overhead metadata và scheduling sẽ lớn hơn lợi ích.
Graph generation bằng vòng lặp lúc parse khác runtime mapping; tránh gọi source API ở top-level để đếm tasks.
Một shop thiếu manifest phải xuất hiện trong coverage check, không được biến mất khỏi danh sách rồi coi là đủ.

## 6. Params, Variables, Connections, XCom và templates

| Cơ chế | Dùng cho | Không dùng thay cho |
| --- | --- | --- |
| Params | Cấu hình của run như date range hoặc input manifest, có thể kiểm bằng JSON Schema | Quyền truy cập hoặc business validation đầy đủ |
| Variables | Cấu hình dùng chung theo deployment/team policy | Per-run outputs hay source checkpoint duy nhất |
| Connections/secrets backend | Service credentials và connection settings | Payload nghiệp vụ |
| XCom | Output references nhỏ giữa task instances | Durable raw/state ledger |
| Templates/context | Đưa context runtime vào fields được hỗ trợ | SQL parameter binding hoặc input authorization |

Params runtime phải được đọc trong task/context; `dag.params` ở parse time chỉ biểu diễn defaults.
Một chuỗi giống ngày hợp lệ chưa chứng minh được phép backfill ngày đó hoặc input version còn tồn tại.
Nguồn: [Params](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/params.html).

Jinja rendering chỉ áp dụng fields mà Operator khai báo hỗ trợ; không mặc định mọi Python argument đều render.
TaskFlow Python dùng execution context thay vì giả định chuỗi `"{{ ds }}"` sẽ tự thành ngày.
Với interval-based run, truyền start/end theo contract; dùng bind parameters của DB client cho giá trị SQL.
Nguồn: [Operator templating](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/operators.html), [Templates reference](https://airflow.apache.org/docs/apache-airflow/stable/templates-ref.html).

Ví dụ manifest ID được resolve một lần cho run rồi truyền downstream làm build/retry dễ đối soát.
Nếu mọi task tự đọc Variable `latest_manifest`, input có thể đổi giữa load và reconcile.
Metadata của run cần lưu input đã chọn, bên cạnh cấu hình đang tồn tại tại thời điểm xem UI.

## 7. Thiết kế graph phục vụ vận hành

Task boundary nên tách được lỗi source, load, compute, business gate và publication.
Một task chứa toàn pipeline khó xác định bước nào đã commit; quá nhiều tasks nhỏ lại làm recovery phân mảnh.
Chọn theo side effect, chi phí retry, visibility và nơi compute thực sự chạy.

| Tình huống | Dấu hiệu cần ghi lại | Hành vi mong muốn |
| --- | --- | --- |
| Không có changes hợp lệ | Input coverage + no-change reason | Kết thúc có evidence; không tạo release giả |
| Branch bị skip | Path được chọn và run policy | Audit hiểu vì sao publish không chạy |
| Một mapped load fail | Batch/shop/map identity, sink status | Retry đúng scope, không load lại mọi shop mù quáng |
| Gate fail | Assertion, expected/actual, affected keys | Candidate được hold; approved release còn hiệu lực |
| Audit/cleanup fail | Release đã commit hay chưa | Reconcile thực trạng, không suy release mất chỉ từ màu task |

Tiếp: [03 · Scheduling và recovery](03_scheduling_and_recovery.md), sau đó [04 · Assets](04_assets_and_event_scheduling.md).
Đối chiếu tài liệu stable Airflow 3.x ngày **27/10/2026**; không phải DAG deployment hoặc API catalog đầy đủ.
