# Databricks system · compute, table state và luồng publish

Học Databricks bằng các vai trò trong một pipeline: nơi nhận dữ liệu, nơi giữ table state, engine biến đổi, điều phối, quản trị và serving. Không đưa một node “Databricks” duy nhất vào sơ đồ rồi coi là đã giải thích kiến trúc.

## Tách các thành phần

| Thành phần | Input → output / trách nhiệm |
| --- | --- |
| Cloud object storage | Bytes/files → vùng raw, data files và checkpoint theo cấu hình |
| Delta Lake | Parquet + transaction log → trạng thái table có ACID và lịch sử theo retention |
| Compute | SQL/Python/Spark logic → kết quả query hoặc thay đổi tables |
| Unity Catalog | Identity + object metadata → quyền truy cập, namespace, lineage/audit được hỗ trợ |
| Lakeflow Jobs | Tasks + dependencies/triggers → workflow runs, retries, run evidence |
| Lakeflow pipelines | Định nghĩa datasets/flows → cập nhật batch/streaming datasets theo semantics của loại dataset |
| SQL warehouse | BI/SQL requests → kết quả truy vấn trên dữ liệu được cấp quyền |

Delta mở rộng Parquet bằng transaction log; một folder Parquet tự ghi không tự có Delta semantics. Table commit không đồng nghĩa một release gồm nhiều bảng đã hoàn tất. [Delta Lake](https://docs.databricks.com/aws/en/delta/). SQL warehouse là **compute resource**, không phải một bản sao riêng của toàn bộ data lake. [SQL warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["API / DB / events"] --> I["Collector / connector"] --> R["Cloud files / source log"]
    R --> A["File ingestion / CDC flow"] --> B["Bronze Delta"]
    B --> C["Typed clean + version resolution"] --> V["Silver Delta"]
    V --> M["Business SQL models"] --> G["Gold marts"]
    G --> Q["Quality + reconcile + publish"] --> W["SQL warehouse / BI"]
    J["Lakeflow Jobs: workflow control"] -.-> A
    J -.-> M
    J -.-> Q
    U["Unity Catalog: governance"] -.-> B
    U -.-> V
    U -.-> G
```

Các đường chấm thể hiện điều khiển/quản trị; payload không phải đi xuyên Jobs hay Unity Catalog như một ETL transform.

## Jobs khác pipelines

**Lakeflow Jobs** điều phối một hoặc nhiều tasks: dependency, branch, loop, trigger/schedule và run/retry. Có thể chạy notebook, SQL hoặc tác vụ dbt. Nếu Airflow đã điều phối toàn hệ thống, cần chọn ranh giới: Airflow gọi một Databricks job rồi theo dõi kết quả, không để hai scheduler cùng sở hữu retry/backfill của cùng một phần việc mà không có contract. [Lakeflow Jobs](https://docs.databricks.com/aws/en/jobs/).

Tài liệu hiện tại gọi nhánh declarative là **Spark Declarative Pipelines on Lakeflow**; các tài liệu cũ có thể dùng tên Delta Live Tables / DLT. Lakeflow pipelines mở rộng Apache Spark Declarative Pipelines. Hiểu dataset semantics trước khi sao chép code từ tài liệu cũ. [Current overview](https://docs.databricks.com/aws/en/ldp/).

| Loại dataset | Cần hiểu |
| --- | --- |
| Streaming table | Phù hợp ingestion/biến đổi incremental với giả định nguồn append-only tương ứng; corrections cần cơ chế riêng |
| Materialized view | Lưu kết quả phản ánh trạng thái nguồn; engine có thể refresh incremental khi đủ điều kiện |
| View | Được tính khi dùng, không persist kết quả |

Pipelines có flows/sinks và quản lý thứ tự thực thi. Khả năng incremental refresh phụ thuộc compute, loại query và giới hạn sản phẩm; không hứa mọi batch query sẽ tự biến thành incremental rẻ. [Pipeline concepts](https://docs.databricks.com/aws/en/ldp/concepts).

## Auto Loader là file ingestion

Auto Loader dùng Structured Streaming source `cloudFiles` để nhận files mới từ cloud storage. Checkpoint theo dõi quá trình ingest; cần schema policy, nơi checkpoint ổn định và recovery procedure. Nó không tự biến một API phân trang thành source CDC và không thay thế business dedup theo `order_id`. [Auto Loader](https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/).

Ví dụ một order được xuất ra ba files với ba versions: file discovery đúng vẫn có thể tạo ba records business. Giải quyết theo source key/version; một file đã đọc không đồng nghĩa order đã được publish. Schema drift cần tách “thêm cột kỹ thuật” với “cột tiền đổi đơn vị”; đổi semantics phải có mapping/version và validation.

## Unity Catalog và quyền

UC quản trị assets qua namespace `catalog.schema.object`, grants cho users/groups/service principals, metadata/lineage và audit trong phạm vi được hỗ trợ. Managed và external assets có ownership/lifecycle cần đọc rõ trước khi drop hoặc di chuyển. Đừng cho BI quyền write raw chỉ để kết nối thành công. [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/).

## Case: sales lakehouse có refund đến muộn

Focus question: net revenue theo ngày bán/kênh. Grain Silver `(source, order_line_id)`; source version dùng `updated_at` cùng tie-breaker, không dùng ingestion time để mặc định bản thắng. Raw giữ bytes/metadata để replay; Bronze giữ source fidelity theo contract; Silver chuẩn hóa type/key/status; Gold tổng hợp nghiệp vụ.

1. Ingest batch/files và xác nhận coverage; tăng extract checkpoint sau raw commit bền vững.
2. Chuẩn hóa timezone/currency, quarantine lỗi; không “rơi về” bản cũ khi version mới nhất lỗi.
3. Upsert/delete theo version contract; correction đổi ngày/kênh phải tính lại nhóm cũ và mới.
4. Test keys/nulls/relationships và reconcile control totals trên phạm vi ảnh hưởng.
5. Publish release khi các bảng liên quan sẵn sàng. Nếu Silver đã commit nhưng Gold fail, giữ consumer ở release hợp lệ trước đó theo cơ chế publication đã thiết kế.

Lookback chỉ bắt được phần trễ trong phạm vi chọn. Cần kế hoạch xử lý sửa đổi ngoài cửa sổ và đo mức chênh với nguồn; một Jobs run xanh chưa đủ chứng minh completeness. Retention của raw, log/history và checkpoint phải phù hợp với thời gian replay cần hỗ trợ.

## Gắn vào project workspace

Tách nodes ingestion, Delta tables, transforms, Jobs và SQL serving; gắn tech Databricks theo vai trò. Lưu evidence tới source/config, owner và contract. Phân biệt **planned**, **có cấu hình/code** và **đã kiểm tra runtime tại thời điểm cụ thể**. Một notebook trong repo chưa chứng minh nó đang schedule hay đã chạy thành công.

Databricks là nhánh platform theo nhu cầu governance/workloads; trục học Python → SQL → ingestion → modeling vẫn áp dụng cho hệ nhỏ dùng DuckDB/PostgreSQL. Không bắt buộc cài cả platform để học flow này.

Đọc kèm: [Spark](../../02_Spark/manual/README.md), [dbt system](../../01_dbt/manual/README.md), [raw](../../00_ELT_Flow/manual/03_extract_load_raw.md), [incremental](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

Nguồn chính thức đối chiếu **08/12/2026**, dùng tài liệu Databricks on AWS; cloud, workspace/runtime và các feature limits có thể khác. Không triển khai hoặc chạy workload Databricks trong lần bổ sung tài liệu này.
