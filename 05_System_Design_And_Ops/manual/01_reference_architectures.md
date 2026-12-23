# Các flow kiến trúc DE tham chiếu

Hai flow dưới đây là lựa chọn để hiểu vai trò công nghệ. Chúng không phải checklist cần ghép hết vào một hệ thống. Học cùng một case sales: contract net sales, grain line/order/day, refund attribution và requirements về freshness đã chốt.

## A · API/file → warehouse ELT

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    A["REST API: JSON / files: CSV"] --> P["Python / ingestion connector"]
    P --> R["Warehouse raw schema"]
    R --> C["Target SQL: staging clean"]
    C --> F["Facts / dimensions"] --> M["Mart theo question"]
    M --> G{"Quality + publish"} --> B["SQL / BI / insight"]
    D["dbt project + target adapter"] -.-> C
    D -.-> F
    D -.-> M
    O["Airflow"] -. "run / retry / backfill" .-> P
    O -.-> D
    O -.-> G
```

| Stage | Input → output | Tool và trách nhiệm |
| --- | --- | --- |
| Extract | API pages/files → payload + source context | Python/connector: auth, pagination, limits, bounded extract |
| Load | Payload → raw batch/relations | Loader + warehouse load API; raw có quyền/retention/metadata |
| Clean | Raw → typed staging | SQL target engine; dbt quản lý models và dependencies |
| Model | Staging → facts/dims/marts | SQL modeling đúng grain, tests và metric contracts |
| Publish/serve | Candidate đạt → approved data product | Target/platform release mechanism, BI/query consumers |
| Control | Logical scope → runs/retries/backfills | Airflow gọi loader/model/check jobs, không chuyển mọi payload qua scheduler |

**Cách dùng trong case:** API orders có pagination; load raw trước; dbt staging chuẩn status/currency; aggregate refunds về line và items/payments về order riêng; gate bảo toàn tiền; mart date/channel/currency phục vụ câu hỏi. Refund muộn tác động cả mart ngày đơn cũ nếu contract gắn về ngày đơn.

**Trade-off:** ít thành phần hơn event/lakehouse platform nhưng vẫn phải làm source state, grants, compute cost và publication boundary. Chọn một warehouse; không cần học mọi nền tảng cloud cùng lúc.

## B · Events/files → Databricks lakehouse

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    F["Cloud files: JSON / CSV / Parquet"] --> L["File ingestion"]
    E["App events / CDC"] --> K["Kafka nếu cần log / nhiều consumers"]
    K --> P["Stream consumer / processor"]
    L --> R["Bronze raw tables"]
    P --> R
    R --> S["Spark / SQL clean -> Silver"]
    S --> G["SQL modeling -> Gold marts"]
    G --> Q{"Quality + publish"} --> B["SQL serving / BI / insight"]
    U["Unity Catalog / table governance"] -.-> R
    U -.-> S
    U -.-> G
    O["Platform jobs hoặc Airflow theo boundary"] -.-> L
    O -.-> S
    O -.-> Q
```

| Thành phần | Vai trò | Không nhầm với |
| --- | --- | --- |
| Kafka broker | Giữ/phân phối log records theo partition/offset/retention | Business clean/model engine hoặc archive vô hạn |
| Spark | Compute: scan, parse, JOIN, aggregate, stateful processing khi dùng | Object storage, orchestration hoặc toàn platform |
| Databricks | Platform kết nối compute, workflows, tables và governance | Chỉ một Spark cluster |
| Parquet | File format cột | Transactional table format |
| Delta Lake / Iceberg theo khả năng hỗ trợ | Table state/metadata/commit semantics trên files | Engine chạy SQL |
| Unity Catalog | Access/governance/metadata/lineage theo platform | Payload transport hoặc metric tự đúng |

**Cách dùng trong case:** files và events vào raw; chọn event ID/key/version; clean chuẩn types/dedup/source state; facts/marts có contract; replay/backfill theo raw hoặc log còn trong retention; checkpoints đi cùng sink protocol. Kafka có thể bỏ khỏi nhánh file batch nếu không có yêu cầu event transport.

**Trade-off:** nhiều trách nhiệm về permissions, table maintenance, runtime compatibility, streaming state và cost hơn flow A. Cần diễn đạt requirement nào nhận được lợi ích từ từng phần.

## C · Các graph phối hợp thế nào trong một lần chạy?

Một hệ thống có nhiều graph với node khác nhau. Chọn một Airflow task để gọi `dbt build` không có nghĩa mỗi dbt model trở thành một Airflow task; tương tự, một model SQL có thể tạo nhiều Spark jobs/stages/tasks khi target dùng Spark. Đây là ánh xạ theo thiết kế và runtime, không phải quan hệ một-một.

| Graph / concept | Node và dependency mô tả gì? | Bằng chứng dùng để điều tra |
| --- | --- | --- |
| SQL relational query | Các relation, JOIN/filter/aggregate/window định nghĩa kết quả | Grain, rows trước/sau JOIN, NULL/denominator, query plan |
| dbt model graph | Sources/models/snapshots và các resource dependencies được khai báo | Compiled SQL, manifest, run results, test failures |
| Airflow DAG | Tasks và điều kiện/thứ tự thực thi trong workflow | DagRun, TaskInstance/attempt, task logs và external job ID |
| Airflow asset scheduling | Data asset được báo cập nhật để đánh thức workflow tiêu thụ | Asset event cùng batch/version/scope theo contract của team |
| Spark execution graph | Công việc engine lập kế hoạch và phân phối cho executors | Application/query IDs, jobs/stages/tasks, shuffle/spill/skew |

dbt project tổ chức transformation; Airflow điều phối workflow; Spark thực thi distributed compute. Xem [dbt models](https://docs.getdbt.com/docs/build/models), [Airflow DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html), [Spark execution](https://spark.apache.org/docs/latest/cluster-overview.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TB
    A["Airflow: load raw task"] --> B["Airflow: build candidate task"]
    B --> C["Airflow: validate + publish task"]
    B -. "gọi runtime với input scope" .-> D["dbt: staging -> core -> mart"]
    D -. "SQL qua target adapter" .-> E["Warehouse query hoặc Spark execution plan"]
    E --> F["Candidate table versions + evidence"]
    F -. "kết quả / references" .-> C
    C --> G["Approved release"]
    C -. "sau publish thành công" .-> H["Asset event: release reference"]
    H -. "đánh thức consumer workflow" .-> I["Downstream DagRun"]
```

Đây là **một cách chia task** để minh họa. Có thể tách model groups thành nhiều tasks khi isolation/retry/ownership cần; khi đó phải giữ dependency graph và chất lượng ở các ranh giới. Target trong sơ đồ là lựa chọn warehouse **hoặc** Spark-compatible adapter/engine phù hợp, không bắt buộc thêm một Spark cluster vào flow warehouse.

Asset event nên được phát sau boundary mà consumer cần: `raw_batch_ready` khác `sales_mart_published`. Airflow ghi nhận cập nhật theo khai báo; consumer vẫn phải kiểm tra batch/version, ngày/currency và coverage. Đợi hai asset cùng cập nhật chưa chứng minh chúng thuộc cùng kỳ dữ liệu. [Asset-aware scheduling](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/asset-scheduling.html).

### Khi báo cáo lệch nhưng tất cả tasks đều xanh

1. Xác định release/input scope consumer đã đọc; nối release ID → Airflow run/task → dbt invocation → target query/application IDs theo metadata mình lưu.
2. Kiểm tra source coverage và current-state rule, rồi rows/amount ở các JOIN/aggregate. Một JOIN N:M có thể chạy thành công ở cả dbt lẫn Spark mà vẫn nhân sales.
3. Kiểm tra tests đã chạy và population của tests. `not_null`/`unique` không tự chứng minh net sales đúng hoặc refund muộn đã được đưa về đúng ngày.
4. Nếu nghĩa dữ liệu đúng nhưng chậm, mới lần theo execution plan, shuffle/skew, source/sink bottlenecks. Retry cùng logic sai sẽ tái tạo kết quả sai.

Các IDs không tự liên kết giữa mọi tool. Loader/orchestrator/runner cần ghi correlation metadata và giữ artifacts tương ứng; external success chỉ có nghĩa theo API/contract mình đã kiểm tra. Phần phối hợp này đối chiếu nguồn **27/10/2026**.

## Những ranh giới phải giải thích được ở cả hai flow

- Payload khác metadata/control messages; scheduler/catalog không phải đường ống bắt buộc của mọi bytes.
- ELT/ETL là vị trí transform so với analytical destination; batch/stream là nhịp xử lý.
- Raw giữ input được phép giữ và metadata; clean/model phải có rule và evidence riêng.
- Source cursor, broker offset, event time và business version trả lời các câu hỏi khác nhau.
- Một model/task thành công không chứng minh source coverage, metric hay release đúng.
- Insights cần truy về metric/version/input; nguyên nhân vẫn cần bằng chứng phù hợp.

Đọc theo tech: [Python ingestion](../../01_Foundation/01_Python/manual/01_python_for_elt.md), [API](../../01_Foundation/03_API/manual/README.md), [formats](../../02_Data_Storage/01_Data_Formats/manual/README.md), [Airflow](../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md), [dbt](../../04_Data_Processing/01_dbt/manual/README.md), [Spark](../../04_Data_Processing/02_Spark/manual/README.md), [Kafka](../../04_Data_Processing/03_Kafka/manual/README.md), [Databricks](../../04_Data_Processing/04_Databricks/manual/README.md).

Các product capabilities được liên kết nguồn chính thức và ghi ngày đối chiếu trong manual từng tech; sơ đồ là thiết kế tham chiếu, không chứng minh các services đã triển khai.

## D · Các nhánh mở rộng cùng core flow

| Requirement | Nhánh/công nghệ | Boundary cần giữ |
| --- | --- | --- |
| Shared lake tables/snapshots | [Iceberg](../../02_Data_Storage/05_Iceberg/manual/README.md) + [Lakekeeper](../../02_Data_Storage/06_Lakekeeper/manual/README.md) theo catalog deployment | Files/metadata/catalog/engine khác vai trò; table commit khác release nhiều bảng |
| Stateful event processing | [Kafka](../../04_Data_Processing/03_Kafka/manual/README.md) → [Flink](../../04_Data_Processing/06_Flink/manual/README.md) | Event time/watermark, replay/checkpoint và source/sink guarantee scope |
| ML feature retrieval/serving | [Feast](../../04_Data_Processing/07_Feast/manual/README.md) | Offline/online, point-in-time và availability/freshness cần contract |
| Quality evidence | [Great Expectations](../01_Data_Quality/manual/README.md) cùng existing assertions | Check scope/severity, rejected population và publish decision |
| Lineage/discovery/ownership | [OpenLineage + DataHub](../02_Lineage_And_Catalog/manual/README.md) | Instrumentation/identity/metadata coverage; COMPLETE không tự là business PASS |
| Change delivery | [CI/CD + Jenkins](../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) hoặc implementation phù hợp | Code rollout không tự backfill/rollback data |
| Investigation/operations | [Loki + Grafana](../03_Observability/manual/README.md) với collectors/metric backends | Logs/metrics không tự chứng minh keys/totals/source coverage đúng |

Xem [điều kiện mở rộng và case tích hợp](02_extensions_and_learning_order.md) để chọn theo tải và trách nhiệm của từng thành phần.

## E · Reverse ETL từ mart về CRM và đo lại kết quả

[Case thuê bao](../../00_Business_And_Insight/manual/02_business_domains.md) có A, B, C trả phí đầu kỳ và A, C, D cuối kỳ. Nhóm chăm sóc muốn biết tài khoản nào cần xem xét gia hạn. Tập ứng viên là hiệu hai tập, chỉ có B. D là khách mới. **Chỉ số theo hai mốc không đủ để quyết định liên hệ ngay** vì B có thể đã gia hạn sau mốc chốt hoặc từ chối liên hệ.

Reverse ETL đưa một phần dữ liệu đã duyệt từ nền tảng phân tích sang hệ thống nghiệp vụ. Ví dụ này chỉ thiết kế việc cập nhật cờ nội bộ trong CRM. Việc liên hệ khách cần một quyết định riêng.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  M["Mart thuê bao đã duyệt"] --> E["Account cần xem xét ở mốc chốt"]
  S["Trạng thái hiện tại, quyền và ánh xạ CRM"] --> G{"Đủ điều kiện và duy nhất?"}
  E --> G
  G -->|Đạt| O["Ý định đồng bộ có mã thao tác"]
  G -->|Chưa| H["Giữ lại và ghi lý do"]
  O --> C["Cập nhật cờ nội bộ theo account"]
  C --> R["Biên nhận và đọc lại đích"]
  R --> A["Lịch sử hành động và kết quả"]
  A -.-> F["Phân tích kỳ sau theo cohort gốc"]
```

| Ranh giới | Bằng chứng cần có | Nếu lỗi |
| --- | --- | --- |
| Chọn ứng viên | Tenant × account × kỳ, version metric, snapshot đủ cả hai mốc | Mất snapshot thì giữ lô, không đẩy danh sách hàng loạt |
| Trước khi ghi | Một ánh xạ được phép tới ID đích, kiểm quyền và trạng thái mới nhất | B đã gia hạn hoặc mất quyền thì loại khỏi lượt này. Thiếu mapping thì báo riêng |
| Ghi CRM | Chỉ cập nhật trường do nhóm dữ liệu sở hữu, giữ ghi chú của nhân viên | Dùng khóa thao tác bền vững theo đích × tenant × account × kỳ × hành động × phiên bản ý định, dùng lại khi retry |
| Xác nhận | Phân biệt đã ghi, bị từ chối, chưa rõ và chưa gửi | Timeout sau ghi cần tra biên nhận hoặc đọc lại trước khi thử lại. Không coi mọi lỗi là chưa ghi |
| Sửa muộn | So phiên bản hiện tại với phiên bản định sửa và ghi lại thay đổi | Nếu B đã quay lại, hạ cờ do luồng này quản lý theo chính sách. Không xóa hồ sơ CRM vì khóa không còn ở mart |

Giả sử 100 ứng viên duy nhất, 12 bị loại theo quyền, 3 chưa ghép được, 85 đủ điều kiện. Trong 85 có 82 xác nhận, 2 bị từ chối và 1 chưa rõ. Đối soát `100 = 12 + 3 + 82 + 2 + 1` theo trạng thái cuối của **từng ý định**. Retry tạo thêm lần thử, không tạo thêm ứng viên. Tỷ lệ xác nhận tạm là 82/85, khác tỷ lệ khách gia hạn.

Để đo sau hành động, lưu thời điểm đủ điều kiện, gán nhóm, tác động thực tế và kết quả ở cùng tuổi quan sát. Tránh lấy cờ CRM do chính pipeline ghi làm bằng chứng khách gia hạn. Đọc lại nguồn thanh toán. Muốn đo phần tăng thêm do can thiệp, xem [thiết kế thử nghiệm và kiểm tra phân nhóm](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md).

Tham khảo [các thành phần Reverse ETL](https://docs.hightouch.com/getting-started/concepts), [bảo vệ khi phát lại](05_distributed_recovery.md) và phần serving trong *Fundamentals of Data Engineering* ở [bản đồ nguồn](../../DE_Hub/sources.md).
