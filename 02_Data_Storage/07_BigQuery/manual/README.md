# BigQuery · ELT trên warehouse được quản lý

BigQuery là warehouse phân tích của Google Cloud, tách storage khỏi compute và cung cấp môi trường serverless. Bạn quản lý dữ liệu, quyền và workload thay vì cài database server. SQL vẫn cần thiết kế đúng grain và chi phí; serverless không có nghĩa truy vấn miễn phí. [BigQuery overview](https://docs.cloud.google.com/bigquery/docs/introduction).

## Vị trí trong kiến trúc

| Thành phần | Vai trò / input → output |
| --- | --- |
| Ingestion ngoài warehouse | API/DB → file hoặc records có batch ID, thời gian nguồn và ingestion time |
| Cloud Storage | Giữ raw files, manifest và dữ liệu để replay theo chính sách retention |
| BigQuery datasets/tables | Load records → bảng raw/staging; phân quyền writer/reader |
| SQL hoặc dbt | Bảng raw → typed staging → facts/dimensions → marts |
| Looker hoặc BI khác | Marts và metric contract → truy vấn, dashboard, insight |
| Orchestrator | Điều phối dependencies, retries và publication; không phải nơi mọi row phải đi qua |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["API / DB / files"] --> I["Ingestion + source contract"]
    I --> R["Cloud Storage raw + manifest"]
    R --> L["Load job"] --> B["BigQuery raw tables"]
    B --> T["SQL / dbt: clean + dedup"] --> M["Facts / dimensions / marts"]
    M --> Q["Tests + reconcile + release"] --> BI["Looker / consumers"]
    O["Airflow / scheduler"] -.-> L
    O -.-> T
    O -.-> Q
```

Sơ đồ là một lựa chọn batch ELT, không phải yêu cầu luôn có Cloud Storage, dbt và Airflow cùng lúc. Có thể load batch từ file, ghi streaming bằng Storage Write API hoặc query external data; mỗi cách có contract và recovery riêng. [Loading options](https://docs.cloud.google.com/bigquery/docs/introduction#bigquery-storage).

## Các quyết định cần học

**Dataset/table/view/job.** Dataset là vùng tổ chức và quản lý quyền; table chứa dữ liệu, logical view giữ định nghĩa query, job là một lần thực hiện load/query/copy/export. Tách tên object với run ID để retry không bị hiểu nhầm thành một batch mới. [BigQuery resources](https://docs.cloud.google.com/bigquery/docs/introduction#bigquery-resources).

**Partition và clustering.** Chọn partition theo cách đọc và sửa dữ liệu; event date và ingestion date trả lời hai câu hỏi khác nhau. Filter phù hợp trên partition column giúp bỏ qua partition không cần đọc. Clustering tổ chức blocks theo các cột thường lọc; có thể kết hợp với partitioning. Không tạo partition theo từng customer ID chỉ vì đó là business key. [Partitioned tables](https://docs.cloud.google.com/bigquery/docs/partitioned-tables).

**Incremental.** `MERGE` hỗ trợ thay đổi bảng theo điều kiện match, nhưng không thay bạn quyết định key, bản ghi thắng và delete semantics. Chuẩn bị source chỉ còn một version hợp lệ cho mỗi key; giữ version mới bị lỗi trong quarantine/hold thay vì âm thầm phục hồi version cũ. Khi bản sửa đổi chuyển `order_date`, cần xử lý cả partition cũ và mới. [GoogleSQL DML](https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/dml-syntax).

**Chi phí.** Phân biệt storage với compute, on-demand bytes processed với capacity-based compute. Dùng dry run/ước lượng, giới hạn bytes billed và filter/projection trước khi chạy lớn. `LIMIT 10` không đảm bảo scan ít dữ liệu, đặc biệt bảng không clustered. [Estimate and control costs](https://docs.cloud.google.com/bigquery/docs/best-practices-costs).

## Case: doanh thu ngày có đơn đến trễ

Focus question: doanh thu ròng theo ngày bán và kênh đã thay đổi bao nhiêu sau refund? Chốt grain fact là `(source, order_line_id)`; `updated_at` là thời gian phát hiện bản sửa, `order_date` là thời gian ghi nhận nghiệp vụ. Ví dụ lookback 3 ngày chỉ là chính sách minh họa, phải đo độ trễ thật.

1. Lưu raw cùng `batch_id`, source cursor và checksum/coverage; chỉ tăng checkpoint sau khi batch raw bền vững.
2. Load staging theo batch, kiểm tra schema/key và chọn latest version có thứ tự xác định.
3. Áp dụng upsert/delete vào fact; tính lại các ngày cũ/mới bị ảnh hưởng.
4. Reconcile row/key counts, tổng gross/refund/net và time coverage với nguồn; publish khi đạt contract.
5. Backfill riêng cho sửa đổi ngoài lookback. Query thành công không chứng minh source đầy đủ.

Nếu load thất bại, retry batch đã lưu. Nếu model sai, replay từ raw với logic mới. Nếu BI còn số cũ, kiểm tra cả mart publication và cache BI; không mặc định lỗi ở ingestion.

## Khi chọn

Phù hợp khi đã ở Google Cloud và cần SQL warehouse được quản lý cho ELT/BI. Với dữ liệu vừa một máy, DuckDB/PostgreSQL có thể đủ; học BigQuery bằng kiến trúc không yêu cầu tạo tài khoản trả phí. Đây là tài liệu thiết kế, không xác nhận project nào đã triển khai BigQuery.

Đọc trước: [SQL](../../../01_Foundation/02_SQL/manual/README.md), [modeling](../../03_Data_Warehouse/manual/01_modeling_for_questions.md), [incremental](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md). Đọc tiếp: [Looker](../../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/README.md).

Nguồn chính thức đối chiếu **08/12/2026** ở từng phần; pricing, quotas và integrations phải kiểm tra lại theo region và cấu hình thực tế.

[Đi sâu vào sự kiện GA4, mảng lồng nhau và cập nhật muộn](01_event_export.md) · [Các lựa chọn lưu trữ](../../README.md).
