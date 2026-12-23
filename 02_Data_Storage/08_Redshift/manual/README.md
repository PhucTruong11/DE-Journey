# Amazon Redshift · warehouse MPP trong hệ AWS

Redshift là warehouse SQL phân tích. Ở mô hình provisioned, leader lập kế hoạch và phối hợp compute nodes/slices chạy song song; Redshift Managed Storage tách tầng lưu trữ khỏi compute. SQL có nguồn gốc PostgreSQL nhưng không được xem là PostgreSQL tương đương tính năng và hành vi. [Architecture](https://docs.aws.amazon.com/redshift/latest/dg/c_high_level_system_architecture.html).

## Vị trí và input/output

| Stage | Input → output | Điều phải quyết định |
| --- | --- | --- |
| Raw lake | API/DB extracts → objects trên S3 | Fidelity, manifest, IAM, retention |
| Load | Objects theo batch → staging tables | Schema, batch identity, reject policy |
| Transform | Staging → facts/dimensions/marts | Grain, dedup, corrections/deletes |
| Serve | Marts đã kiểm tra → BI queries | Grants, freshness, metric definition |
| Operate | Runs/query history → bằng chứng vận hành | Queue time, runtime, cost, source completeness |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["API / operational DB"] --> I["Extract / CDC collector"] --> R["S3 raw + batch manifest"]
    R --> C["COPY to Redshift staging"] --> D["SQL / dbt transforms"]
    D --> F["Facts + dimensions"] --> G["Tests / reconcile / release"] --> B["BI / Looker"]
    A["Airflow / scheduler"] -.-> C
    A -.-> D
    A -.-> G
```

`COPY` nạp dữ liệu song song và phù hợp bulk loading hơn chuỗi insert từng row. Nó là bước load, không tự chốt business key, freshness hay đúng tổng doanh thu. [COPY loading](https://docs.aws.amazon.com/redshift/latest/dg/c_best-practices-use-copy.html).

## Provisioned và Serverless

Provisioned: chọn và vận hành capacity của cluster; hiểu distribution và data movement khi JOIN. Managed Storage không đồng nghĩa mọi dữ liệu chính là các file Parquet bạn tự quản trên S3. [System architecture](https://docs.aws.amazon.com/redshift/latest/dg/c_high_level_system_architecture.html).

Serverless: AWS quản lý capacity nền; **namespace** tổ chức dữ liệu, **workgroup** tổ chức compute/resources. Vẫn cần quyền, giới hạn chi phí và thiết kế query. Không chọn Serverless chỉ vì tên nghe nhẹ hơn cho máy cá nhân; đây là dịch vụ cloud. [Redshift Serverless](https://docs.aws.amazon.com/redshift/latest/mgmt/serverless-whatis.html).

## Các concept ảnh hưởng trực tiếp pipeline

- **Distribution / sort / compression:** distribution ảnh hưởng dữ liệu nằm ở đâu khi JOIN/aggregate; sort ảnh hưởng khả năng bỏ qua blocks; chọn theo workload, tránh khóa phân phối lệch nặng vào một nhóm. Bắt đầu từ các lựa chọn tự động rồi xem query plan và số liệu thực tế. [Table design](https://docs.aws.amazon.com/redshift/latest/dg/c_designing-tables-best-practices.html).
- **Keys và tests:** `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY` là thông tin cho planner, không được thực thi khi load; `NOT NULL` được thực thi. Chỉ khai báo key khi pipeline thật sự giữ được tính đúng của nó. dbt uniqueness/relationships tests và reconcile vẫn cần thiết. [Constraints](https://docs.aws.amazon.com/redshift/latest/dg/t_Defining_constraints.html).
- **MERGE:** ghép source vào target theo match condition để update/delete/insert; chuẩn bị source duy nhất theo business key trước, không để nhiều source rows match cùng target row. Watermark của ingestion khác phạm vi dữ liệu transform. [MERGE](https://docs.aws.amazon.com/redshift/latest/dg/r_MERGE.html).

## Case: sales warehouse từ nhiều nguồn

Focus question: doanh thu ròng của từng cửa hàng theo ngày địa phương. Grain `(source, order_line_id)` tránh va chạm ID giữa hệ thống. Giữ timestamp chuẩn UTC cùng business date tính theo timezone đã chốt. Raw batch được commit trước khi đánh dấu extract hoàn tất.

Load batch vào staging → kiểm tra key/type → chọn version theo `source_updated_at` và tie-breaker → merge fact → tính lại các store/day bị ảnh hưởng → reconcile gross/refund/net → release. Nếu refund sửa đơn từ tháng trước, lookback ngắn không đủ: cần source CDC/cursor tin cậy hoặc reconciliation/backfill định kỳ có scope rõ.

Retry `COPY` không nên tùy tiện append lại cùng batch vào bảng phục vụ. Lưu batch identity, làm sạch/thay staging của đúng run và áp dụng thay đổi idempotent. Nếu một model phía sau lỗi, giữ release cũ cho consumer và chạy lại phạm vi bị ảnh hưởng; một load thành công không có nghĩa cả pipeline đã publish.

## Khi chọn và giới hạn

Phù hợp khi dữ liệu/đội ngũ ở AWS và cần warehouse tập trung cho SQL/BI. S3 lake, Redshift warehouse và engine query lake là các vai trò riêng; không phải case nào cũng cần cả Spark, Trino và Redshift. Tài liệu không tạo cluster, kích hoạt ingestion hay xác nhận runtime project.

Đọc trước: [modeling](../../03_Data_Warehouse/manual/01_modeling_for_questions.md), [incremental](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md). So sánh vai trò với [BigQuery](../../07_BigQuery/manual/README.md), [ClickHouse](../../09_ClickHouse/manual/README.md).

Nguồn chính thức đối chiếu **08/12/2026**. Node types, capacity modes, integrations và SQL support cần kiểm tra theo deployment/version cụ thể.
