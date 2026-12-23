# 01 · Airflow architecture và task design

Đầu vào: workflow definition, service connections, input scope và dependencies.
Đầu ra: task execution có trạng thái, output references và recovery boundaries rõ.

## 1. DAG definition, run và task instance

DAG definition mô tả graph công việc và các cấu hình điều phối.
DAG run là một lần thực hiện workflow trong một context; task instance là lần thực hiện một task trong run đó.
Task definition và instance không đồng nhất: cùng một task có thể xuất hiện trong nhiều runs và nhiều attempts.

| Khái niệm | Trách nhiệm | Không tự bảo đảm |
| --- | --- | --- |
| DAG | Dependencies giữa các tasks, schedule và execution policy | Source completeness hoặc metric correctness |
| Task | Một đơn vị công việc có boundary/side effects rõ | Atomic write nếu code/sink chưa hỗ trợ |
| Operator/TaskFlow task | Cách biểu đạt công việc và integration | Mọi computation chạy trong scheduler |
| Task instance/attempt | Trạng thái chạy của task trong run, gồm retry | Dataset version mới theo mỗi attempt |
| Provider/Hook | Integration/API client cho external system | Business contract và quyền phù hợp sẵn có |

Dependency `A → B` nghĩa B được xem xét chạy theo trạng thái/rule liên quan A.
Nó không tự chuyển payload từ A sang B hoặc kiểm tra schema của output.

## 2. Thành phần Airflow 3.x

| Thành phần | Vai trò |
| --- | --- |
| DAG bundle | Phân phối/nhận diện version của workflow definitions |
| DAG processor | Parse definitions và serialize metadata của DAG |
| Scheduler | Xác định task instances đủ điều kiện chạy |
| Executor | Cơ chế trong scheduler dùng để thực thi/dispatch tasks theo executor đã cấu hình |
| Workers/task runtime | Nơi task code thực sự chạy; có thể local hoặc trên workers/pods riêng |
| API server | REST/UI và communication qua Execution API của task runtime trong Airflow 3 |
| Metadata database | Trạng thái DAG/task/run và orchestration metadata |
| Triggerer | Chạy triggers cho operators hỗ trợ deferral, khi deployment sử dụng |

Executor không phải một storage hoặc transformation engine.
Workers có thể gọi warehouse/Spark/platform job; Airflow chỉ giữ control/job references cần thiết.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    B["DAG bundle/version"] --> DP["DAG processor"]
    DP --> DB["Airflow metadata database"]
    DB <--> S["Scheduler + configured executor"]
    S -. "dispatch" .-> W["Task runtime / workers"]
    W -. "task state/API" .-> A["API server"]
    A <--> DB
    W --> L["Loader / SQL / dbt / job client"]
    L <--> D["External data storage + compute"]
```

Đây là sơ đồ trách nhiệm, không áp đặt số processes/machines.
Trong Airflow 3, task SDK/runtime trao đổi trạng thái qua API; không thiết kế tasks tự truy cập trực tiếp metadata DB như business database.
Nguồn: [Architecture overview](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/overview.html).

## 3. Control metadata và business data

Metadata DB ghi rằng task nào chạy và thành công; warehouse/object storage chứa payload nghiệp vụ.
Cùng dùng PostgreSQL không có nghĩa hai vai trò đó nên dùng chung schema hoặc quyền ghi.
Logs, run IDs và job IDs giúp truy vết; không thay raw lineage hoặc source completeness ledger.

| Đối tượng | Nơi giữ phù hợp | Tham chiếu truyền giữa tasks |
| --- | --- | --- |
| Raw payload | Raw tables/files có quyền | Batch ID, location và completion state |
| Candidate models | Candidate schema/table/release area | Candidate/release ID, logic version |
| Compute job | Engine/platform job service | External job ID, status endpoint |
| Source cursor | Durable extraction/load state theo protocol | State reference, không dùng task retry count |
| Secrets | Connections/secrets backend theo policy | Connection ID, không truyền password qua output |

## 4. Task boundary theo input/output

Một task cần biết scope nào được đọc, output nào được tạo và dấu hiệu nào chứng minh complete.
Boundary tốt bám theo side effects/commit/recovery, không chỉ chia mỗi hàm Python thành một task.

| Task kiểu | Input contract | Output contract | Success nghĩa là |
| --- | --- | --- | --- |
| Load raw | Source scope + batch identity | Committed raw batch + counts/context | Đích ghi hoàn tất theo load protocol |
| Submit/wait job | Input version + code + execution config | Job ID và verified terminal result | Job đạt điều kiện và output sẵn sàng |
| Transform | Raw/reference versions + logic | Candidate relations | Models build xong theo scope, chưa nhất thiết published |
| Quality gate | Candidate + business assertions | Checks/severity/evidence | Mọi điều kiện chặn publish đều đạt |
| Publish | Approved candidate + prior release | Serving reference/release state | Consumer đọc được đúng release đã chấp nhận |

Submit job thành công không đồng nghĩa external job đã xử lý xong.
Một worker chết sau sink commit nhưng trước task success tạo trạng thái không chắc chắn: retry phải nhận diện output đã ghi.

## 5. XCom: truyền references, không mặc định truyền dataset

XCom truyền giá trị serializable giữa task instances, phù hợp lượng dữ liệu nhỏ.
Ví dụ về nội dung: `batch_id`, `raw_uri`, `candidate_id`, `row_count`, `external_job_id`.
Dataset/DataFrame lớn ở storage được worker/engine truy cập; không dựa vào local path của worker khác.
XCom backend có thể thay đổi cách lưu, nhưng không thay data contract.

XCom không phải durable extraction cursor: retry/task lifecycle có thể xóa XCom của attempt chưa thành công.
Nguồn: [XComs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/xcoms.html).

## 6. Connections và cấu hình runtime

Connection ID trỏ thông tin kết nối/credentials cho Hook hoặc task integration.
Connections có thể lấy từ metadata DB, environment hoặc secrets backend theo deployment.
Workers/runtime cần quyền tới đúng source/sink; việc nhìn thấy Connection ID chưa chứng minh network/auth đã đáp ứng.
Không hardcode secrets trong DAG hoặc đưa chúng vào XCom/log.
Nguồn: [Managing connections](https://airflow.apache.org/docs/apache-airflow/stable/howto/connection.html).

## 7. Parse time khác task execution time

DAG files được processor parse lặp lại để hiểu graph.
External API calls, truy vấn source nặng hoặc logic đọc “latest input” trong top-level definition làm parse phụ thuộc dữ liệu/runtime.
Các thao tác có side effects và I/O nghiệp vụ thuộc task execution boundary.
Khi tasks có thể chạy ở máy khác, filesystem local của task trước không phải implicit shared storage.

## 8. Failure concepts

| Hiện tượng | Điều cần phân biệt |
| --- | --- |
| Task queued lâu | Capacity/pool/executor limits khác job logic bị lỗi |
| Task success, mart thiếu | Success condition có thể chưa đo coverage hoặc external job readiness |
| Retry tạo duplicate | Input/output identity và sink protocol chưa idempotent |
| Task sau không thấy file | Workers không dùng cùng durable/shared storage |
| Metadata DB quá tải | Quá nhiều orchestration metadata/payload hoặc deployment capacity issue |

## Ranh giới hiểu đúng

Airflow điều phối công việc; task runtime và external engines mới thực thi compute theo thiết kế.
DAG edge, XCom reference và dataset lineage là ba quan hệ khác nhau.
Task boundaries phải chỉ ra side effect, completion evidence và cách retry khi kết quả chưa chắc chắn.
Tiếp: [02 · DAG, tasks và dependencies](02_dag_tasks_and_dependencies.md), sau đó [03 · Scheduling và recovery](03_scheduling_and_recovery.md).
