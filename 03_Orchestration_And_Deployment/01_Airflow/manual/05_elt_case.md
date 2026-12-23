# 05 · Case Airflow: daily sales ELT và publish có kiểm soát

Ví dụ này mô tả architecture và task contracts, không phải một DAG deployment có sẵn.
Focus question: net sales theo ngày/channel là bao nhiêu tại as-of, và refund muộn ảnh hưởng kỳ nào?

## 1. Business và data contract

| Thuộc tính | Quy tắc tham chiếu |
| --- | --- |
| Population | Orders thuộc trạng thái hợp lệ, một shop, cùng currency |
| Metric | Sales sau giảm giá − successful refunds; payments là measure riêng |
| Time basis | Ngày đặt đơn; refund gắn về đơn gốc nên ngày cũ có thể đổi |
| Output grain | Ngày đơn × channel × currency |
| Freshness | Báo cáo đầu ngày theo cutoff đã thỏa thuận |
| Consumer | SQL/BI chỉ đọc release đã chấp nhận và biết as-of |

Nguồn gồm orders, order_items, payments và refunds.
IDs/source versions xác định state; order date không thay cho extraction cursor.

## 2. Data plane và Airflow control plane

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["DB / API / files"] --> E["Python hoặc connector"]
    E --> R["Raw + source/batch metadata"]
    R --> T["Target compute: clean + models"]
    T --> M["Candidate daily mart"]
    M --> Q{"Coverage + business gate"}
    Q -->|đạt| P["Publish serving reference"] --> B["BI / SQL"]
    Q -->|lỗi| H["Hold candidate; giữ approved release"]
    A["Airflow tasks"] -.-> E
    A -.-> T
    A -.-> Q
    A -.-> P
```

Airflow task có thể gọi Python code, connector job, dbt invocation hoặc Spark/platform job.
Target engine lưu/biến đổi dữ liệu; metadata DB của Airflow không chứa các bảng sales.

## 3. Task graph theo trách nhiệm

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    W["Wait for source readiness"] --> L["Load raw"]
    L --> C["Resolve state + clean"]
    C --> M["Build core + marts"]
    M --> G["Reconcile candidate"]
    G --> P["Publish approved candidate"]
    P --> O["Record release outcome"]
```

C và M có thể cùng một transformation invocation khi boundary đó phù hợp.
Không bắt buộc mỗi dbt model là một task Airflow; chọn granularity theo recovery và visibility cần thiết.

| Task | Input | Output evidence | Completion condition |
| --- | --- | --- | --- |
| Readiness | Expected sources, cutoff, interval | Coverage/readiness decision | Đủ inputs hoặc partial policy được phép |
| Load raw | Source scope, batch identity, connection ID | Raw batch/manifest, checksum/counts | Sink hoàn tất và load ledger nhất quán |
| Clean/state | Raw versions, schema và source rules | Typed current-state/candidate refs | Types/keys/references đạt policy |
| Build models | Fixed inputs, code/metric version | Candidate facts/mart, job/artifact refs | Engine job kết thúc đúng và outputs có mặt |
| Reconcile | Candidate + contract/assertions | Checks với severity/evidence | Không còn blocker về coverage/business totals |
| Publish | Approved candidate + prior release | Serving reference/release/as-of | Consumer nhìn đúng candidate được chấp nhận |
| Record outcome | Release state và task/run context | Run↔batch↔logic↔release linkage | Metadata phản ánh kết quả hoặc có reconcile path |

## 4. Metadata truyền giữa tasks

XCom phù hợp `batch_id`, `input_manifest_uri`, `candidate_id`, `job_id` và trạng thái nhỏ.
Payload ở storage/relations mà runtime được phép đọc.
Source cursor được giữ trong durable ingestion/load state; không đặt nó chỉ trong XCom của attempt.
External job ID giúp retry biết đã có job chạy thay vì submit trùng không kiểm soát.

## 5. Modeling được gọi bởi workflow

Refund transactions được aggregate về line trước JOIN với order items.
Items và payments aggregate riêng về order; daily mart được roll-up từ order grain.
Nếu chỉ JOIN items × payments theo order_id, workflow có thể success nhưng sales bị nhân.
Nếu chỉ dùng key tests mà không đối soát measures/coverage, lỗi business vẫn lọt qua.
Chi tiết graph/model nằm ở [dbt sales ELT case](../../../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md).

## 6. Refund đến muộn

Một refund mới nhận ngày 26 có thể gắn với order ngày 20.
Ingestion nhận change theo source version/window; model tìm affected line/order và business date.
Mart ngày 20 được tính lại; chỉ build partition ngày 26 không đủ theo metric contract này.
Nếu chạy historical as-of trước lúc refund được nhận, input selection phải loại version chưa được biết lúc đó.

Đây là hai trục: thời điểm nghiệp vụ của metric và thời điểm hệ thống biết input.
Airflow interval chỉ là context điều phối; source/model logic phải ánh xạ hai trục một cách rõ ràng.

## 7. Failure và recovery matrix

| Tình huống | Airflow/task behavior | Dữ liệu consumer |
| --- | --- | --- |
| Source chưa đủ | Wait/timeout hoặc policy partial rõ | Approved release trước, có freshness label |
| Load timeout, outcome chưa chắc | Kiểm tra batch/manifest trước retry | Chưa coi raw partial là input complete |
| Invalid amount/schema | Fail/hold candidate, không retry mù | Giữ release trước |
| dbt/Spark job fail | Retry/resume theo job/input/code identity | Không công bố candidate dở |
| Gate fail | Dừng publish branch, ghi evidence | Giữ release trước |
| Publish commit xong, worker chết | Reconcile serving reference trước khi lặp | Output đã commit không được nhân lại |
| Metadata write sau publish fail | Reconcile run/release ledger | Không báo sai rằng release chưa tồn tại |

## 8. Publish không được suy từ task success

Một dbt build gồm nhiều statements/models không tự tạo một transaction toàn bộ graph.
Candidate area và controlled reference switch là một cách tách build khỏi serving, tùy engine.
Nếu candidate views đọc raw mutable, việc đổi pointer chưa bảo đảm dữ liệu release ổn định; cần input snapshot/as-of hoặc materialization phù hợp.
Publish protocol phải phù hợp engine/catalog và concurrency; không giả định mọi warehouse có cùng transactional DDL.

## 9. Capacity và security

Pools giới hạn tải tới API/DB; active-run/backfill limits hạn chế chồng lấp.
Single-writer hoặc partition/version policy ngăn daily run và backfill đè cùng output.
Connections dùng quyền tối thiểu cho load, transform và serve; secrets/payload nhạy cảm không nằm trong XCom/log.

## 10. Cùng case, tách workflows bằng asset contracts

Khi ingestion do team/source khác sở hữu, có thể tách producer DAGs khỏi consumer transformation DAG.
Producer orders/refunds chỉ phát raw-ready events sau commit và coverage checks; consumer resolve compatible manifests trước build.
Ordinary AND giữa hai assets chỉ là scheduling signal, chưa bảo đảm cùng business partition/cutoff.
Đọc [assets và partition readiness](04_assets_and_event_scheduling.md) trước khi chọn event schedule thay lịch giờ.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    O["Orders producer: commit M25-O"] --> OA["orders_raw asset event"]
    R["Refunds producer: commit M25-R"] --> RA["refunds_raw asset event"]
    OA -.-> C["Consumer DAG: resolve manifests + coverage"]
    RA -.-> C
    C --> B["dbt/Spark build + business gate"] --> P["Publish release S25"]
    P --> A["approved_sales asset event"]
    A -.-> D["Downstream consumer"]
```

| Boundary | Contract trong case | Failure cần xử lý |
| --- | --- | --- |
| Raw-ready | Batch committed, source cutoff, expected shop coverage, schema version | Commit xong nhưng signal thiếu; retry/reconcile theo ledger |
| Consumer input | Chốt pair manifests phù hợp và affected business dates | Events khác cutoff không được ghép mù |
| Build/gate | Candidate + logic version, key/measure/coverage checks | Gate fail thì hold; không phát approved-sales signal |
| Approved-sales | Serving reference trỏ release đã chấp nhận, as-of rõ | Publish xong nhưng audit/signal fail cần reconcile |

Nếu event kích hoạt consumer, không suy ngày cần xử lý bằng `ds`; manifest và affected keys quyết định scope.
Nếu refunds source xác nhận zero changes, metadata vẫn cần chứng minh coverage đã hoàn tất.
Một consumer run có thể gộp nhiều events; idempotency theo batch/release contract bảo vệ tác động lặp.
Asset graph cung cấp quan hệ dữ liệu giữa workflows; task graph cho biết các bước bên trong consumer được phép chạy thế nào.

## Sự cố cụ thể khi retry qua nửa đêm

Lô giao vận ngày D đã chốt danh sách kiện nhưng chỉ nhận một trong hai phân vùng quét. Lần chạy kế tiếp đi qua nửa đêm. Nếu task lấy ngày hiện tại để tìm file, nó có thể trộn danh sách D với lần quét D+1. Đóng gói ngày nghiệp vụ, timezone, danh sách partition mong đợi và ID snapshot thành một hợp đồng đầu vào. Dùng lại hợp đồng khi retry.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Kỳ D và manifest kỳ vọng"] --> B{"Đủ hai phân vùng?"}
  B -->|Chưa| C["Giữ release cũ và ghi partition thiếu"]
  C --> D["Bổ sung đúng kỳ D"]
  D --> B
  B -->|Đủ| E["Tạo candidate riêng cho D"]
  E --> F["Đối soát ba kiện rồi mới đổi release"]
```

Vòng lặp là quy trình phục hồi qua các lần thử. DAG của một lần chạy vẫn phải phi chu trình. Nếu sửa nguồn tạo manifest mới, ghi quan hệ thay thế và chạy lại mọi task phụ thuộc vào bản cũ. [Airflow best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html) và [case giao vận](../../../00_Business_And_Insight/manual/02_business_domains.md) giải thích thêm.

## Ranh giới hiểu đúng

Một workflow đáng tin nối question → input versions → compute outcome → checks → published release.
Dag-run xanh chỉ có ý nghĩa theo các conditions/trigger rules đã thiết kế.
Nguồn: [Best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html), [XCom](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/xcoms.html), [DAG runs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html).
Đối chiếu **27/10/2026**, kiến trúc tham chiếu theo Airflow 3.x.

[Kiểm kết quả ở phía consumer và chống công bố chồng lấn](../../../05_System_Design_And_Ops/manual/05_distributed_recovery.md).
