# 02 · System architecture và input/output từng stage

Đầu vào: focus question, metric/grain, source contract, volume, freshness và quyền lưu dữ liệu.
Đầu ra: sơ đồ trách nhiệm, stage I/O và các quyết định về state, quality, publish và recovery.

## Chọn nơi biến đổi dữ liệu trước khi chọn công cụ

Ví dụ cùng một nguồn đơn hàng trả về mã đơn, thời điểm, giá trị, số điện thoại và ghi chú tự do. Báo cáo chỉ cần ba trường đầu. Đích phân tích ở đây là kho dữ liệu. Xác định rõ đích này trước khi gọi tên ETL hoặc ELT.

| Ranh giới | Dòng xử lý | Khi nào hợp lý? | Khi logic sai |
| --- | --- | --- | --- |
| ETL | Đọc nguồn → chọn trường được phép, chuẩn hóa và tính ở ngoài kho → nạp kết quả | Kho chỉ nhận schema cố định hoặc không đủ khả năng biến đổi | Cần dữ liệu đầu vào được phép lưu ở phía trước hoặc đọc lại nguồn |
| ELT | Đọc phần nguồn được phép → nạp raw có kiểm soát vào kho → dựng staging, fact, mart tại đích | Cần nhiều cách tính, nguồn khó đọc lại và kho đủ compute | Đọc đúng phiên bản raw để tính lại các nhóm ảnh hưởng |
| Kết hợp | Loại dữ liệu nhạy cảm tại biên → nạp phần còn lại → chuẩn hóa, mô hình hóa ở đích | Nhóm phân tích cần tính lại nhưng không được tiếp nhận toàn bộ payload | Phát lại được phần đã giữ. Trường đã loại phải xem xét lại quyền và khả năng lấy từ nguồn |

Trong nhiều bài toán phân tích, ELT cho phép đổi cách gắn ngày hoàn tiền mà không gọi lại API. Chi phí đổi lại là quản lý quyền ở raw, lưu nhiều phiên bản, kiểm soát số byte quét và dọn dữ liệu hết hạn. Nếu raw chỉ giữ trạng thái mới nhất thì ELT cũng không tự khôi phục được lịch sử.

**Chọn nhịp riêng.** Báo cáo sáng hôm sau có thể chạy theo lô dù dùng ETL hay ELT. Với cảnh báo trong vài phút, đo trễ nguồn và thời gian xử lý trước khi thêm luồng liên tục. Bảng đã nhận dữ liệu mới vẫn có thể thiếu một kỳ đóng sổ. Đọc [so sánh ETL và ELT của AWS](https://aws.amazon.com/compare/the-difference-between-etl-and-elt/) và [ước lượng tải trước khi chọn kiến trúc](../../../05_System_Design_And_Ops/manual/03_design_review.md).

## Ba mặt của hệ thống

| Mặt | Trách nhiệm | Thành phần tiêu biểu |
| --- | --- | --- |
| Data plane | Đọc, ghi và biến đổi payload | Source, loader, storage, SQL/Spark engine, marts |
| Control plane | Quyết định khi nào chạy và điều phối phụ thuộc | Airflow, run state, retries, backfill, release controls |
| Metadata/governance | Mô tả nghĩa, nguồn gốc, version, owner và access | Schema, metric contract, lineage, batch/run ledger |

Airflow gọi loader/engine; không phải nơi mọi rows phải đi qua.
Storage giữ dữ liệu; compute thực hiện parse, clean, JOIN và aggregation.
Metadata phát sinh tại nhiều stage, không chỉ sau khi modeling xong.

## Data flow ELT tham chiếu

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["DB / API / JSON / CSV / events"] --> E["E: collector hoặc connector"]
    E --> L["L: raw tables hoặc raw files + batch context"]
    L --> C["T: clean + standardize + resolve state"]
    C --> F["T: facts + dimensions"]
    F --> M["T: marts + metrics"]
    M --> G{"Quality gate"}
    G -->|đạt| P["Publish release"] --> V["SQL / BI / API consumer"]
    G -->|lỗi| H["Hold candidate; giữ release được chấp nhận"]
    O["Airflow: schedule + dependencies + recovery"] -.-> E
    O -.-> C
    O -.-> G
    MD["Metadata + lineage + ownership + access"] -.-> L
    MD -.-> F
    MD -.-> P
```

Raw, staging, core và marts là trách nhiệm logic; có thể là schema/view/table trên cùng nền tảng.
Bronze/Silver/Gold mô tả mức hoàn thiện dữ liệu; fact/dimension mô tả mô hình nghiệp vụ bên trong các lớp.
Không bắt buộc mọi layer là một service hoặc một bản sao vật lý riêng.

## Ingestion, crawling, clean và serving thuộc trục nào?

| Trục | Ví dụ | Cách hiểu |
| --- | --- | --- |
| Source/collection method | API extraction, file pickup, DB/CDC, crawl/scrape web | Cách nhận input; crawling nằm trong phần collection/extract của ingestion |
| Processing stage | Ingest, parse/clean, resolve state, model, reconcile, publish | Công việc thực hiện lên input và điều kiện đi tiếp |
| Data layer | Landing nếu cần, raw/bronze, clean/silver, core/marts/gold | Dataset ở mức xử lý/contract nào |
| Compute/interface | Spark engine, PySpark API, Trino SQL engine | Thành phần thực thi hoặc cách diễn đạt công việc |
| Control/metadata | Airflow, manifests, schema/lineage/release registry | Lịch chạy, state, ownership và evidence |

Một record từ web có thể đi qua `crawl/fetch → ingestion raw commit → parse/clean → model → gate/publish → serving`. Capture HTML có grain là page/observation; clean có thể tách thành nhiều product rows. Không suy một request bằng một fact row. [Crawling case](../../../01_Foundation/03_API/manual/02_crawling_and_source_collection.md) giải thích coverage, parser drift và observation time.

Trong lakehouse tham chiếu, Spark viết qua PySpark hoặc SQL có thể build clean/marts; Trino query published tables cho BI. Trino cũng có SQL transforms/writes theo connector support, còn Spark cũng có SQL query workloads; chia vai trò theo workload thay vì buộc hai engines thành hai stages cố định. Xem [Spark/PySpark](../../02_Spark/manual/README.md) và [Trino](../../05_Trino/manual/README.md).

## Stage I/O matrix

| Stage | Input | Công việc | Output | Failure boundary |
| --- | --- | --- | --- | --- |
| Discovery | Question và source context | Chốt metric, grain, owner, freshness | Contracts và source inventory | Thiếu scope hoặc nguồn không đủ lịch sử |
| Extract | Quyền đọc, phạm vi, source state | Đọc pages/files/records/changelog | Payload và source position | Thiếu pages, files dở, source quá tải |
| Load raw | Payload, schema/context | Ghi có kiểm soát, nhận diện batch | Raw input, fingerprint và ledger | Không đánh dấu hoàn tất trước khi ghi bền vững |
| Clean/state | Raw hoàn tất và source rules | Types, keys, enum, dedup, updates/deletes | Typed current-state/history; rejects có lý do | Invalid data hoặc winner rule chưa xác định |
| Core modeling | Dữ liệu chuẩn và metric rules | JOIN, facts/dims, lịch sử, allocation | Models có grain rõ | Fan-out, orphan hoặc dùng sai history |
| Mart/metric | Core models và serving scope | Tổng hợp theo nhu cầu consumer | Marts, numerator/denominator, version | Đổi time basis hoặc mất khả năng đối soát |
| Gate/publish | Candidate và kết quả kiểm tra | Chấp nhận/hold; đổi serving reference | Release được công bố | Consumer nhìn bảng partial hoặc sai version |
| Serving | Approved release và access rule | Query/report/API | Data product với freshness/as-of | Quyền, latency hoặc nghĩa metric không rõ |

Quality checks nằm tại các ranh giới source/raw/clean/model; gate cuối không thay thế các kiểm tra sớm.

## Cách thành phần phối hợp trong batch ELT

1. Python hoặc connector đọc API/DB/files theo source contract.
2. Loader ghi raw và metadata hoàn tất; downstream chỉ nhận input đã sẵn sàng.
3. Engine SQL hoặc Spark đọc raw, clean và áp source-state rules.
4. dbt hoặc transformation code tổ chức core/mart dependencies trên engine tương ứng.
5. Checks và publish boundary quyết định release consumer được phép đọc.
6. Airflow điều phối các bước; metadata nối run, input version và output release.

Transform chạy trên compute của đích phân tích là ranh giới ELT cần nhận diện.
Một Python process clean sau raw load rồi ghi lại engine là kiến trúc raw-first có transform ngoài SQL target; cần ghi rõ thay vì gọi mọi bước là pushdown SQL.

## Các hình thức triển khai

| Hình thức | Data plane | Khi phù hợp |
| --- | --- | --- |
| Local analytics | Python EL → raw tables/files → DuckDB SQL → marts | Hiểu trách nhiệm và dữ liệu vừa khả năng một máy |
| Warehouse ELT | Connector → warehouse raw → warehouse SQL/dbt → marts | Analytics tập trung, concurrency và quản trị theo nền tảng |
| Lakehouse | Raw object storage → Spark/SQL → table format + catalog → serving | Dữ liệu trên object storage, table semantics và nhiều workloads |
| Event-driven | Producer → Kafka → processor → state/sink + archive | Hành động cần cập nhật liên tục và event semantics đã chốt |

Khoảng thời gian load khác vị trí transform; event-driven không tự đồng nghĩa ETL hoặc ELT.
Kafka giữ/phân phối event log; processor mới thực hiện phép tính có state.

## Storage, format, table và platform

| Loại | Vai trò |
| --- | --- |
| Object storage | Lưu objects, access và retention |
| JSON/CSV/Parquet | Biểu diễn payload hoặc dữ liệu trong files |
| Iceberg/Delta | Table metadata và cơ chế quản lý snapshots/transactions theo hỗ trợ |
| Catalog | Tìm bảng/metadata và phối hợp thao tác theo implementation |
| Spark | Engine xử lý phân tán |
| PySpark | Python API để biểu đạt workloads chạy trên Spark |
| Trino | Distributed SQL engine query/transform qua connectors; storage và commit semantics theo nguồn/target |
| Databricks | Platform tích hợp compute, workflows, table/governance và serving |

Nguồn: [dbt models](https://docs.getdbt.com/docs/build/models), [Iceberg specification](https://iceberg.apache.org/spec/), [Medallion architecture](https://docs.databricks.com/aws/en/lakehouse/medallion).

## Tài liệu công nghệ liên quan

[Python](../../../01_Foundation/01_Python/manual/README.md) · [SQL](../../../01_Foundation/02_SQL/manual/README.md) · [Airflow](../../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md) · [dbt](../../01_dbt/manual/README.md) · [Spark](../../02_Spark/manual/README.md) · [Kafka](../../03_Kafka/manual/README.md) · [Databricks](../../04_Databricks/manual/README.md).

## Ranh giới hiểu đúng

Mỗi arrow cần phân biệt payload, control signal và metadata.
Mỗi node cần có input/output, engine thực thi và điều kiện công bố kết quả.
Tắt scheduler không biến nó thành compute; thêm object storage không tự tạo lakehouse.
Tiếp: [03 · Extract, Load và raw](03_extract_load_raw.md).
