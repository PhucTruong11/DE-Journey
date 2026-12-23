# Data warehouse trong flow ELT

**Vai trò:** nền tảng lưu và tính toán dữ liệu phân tích để consumers dùng metric nhất quán với quyền/freshness rõ. Warehouse có thể giữ raw chi tiết, staging, core models và marts; không chỉ chứa bảng tổng hợp cuối cùng.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Source data đã load + metric/grain/source contracts | Compute chạy clean, JOIN, business rules, models và checks | Facts/dimensions/marts hoặc views được publish, kèm metric version và as-of |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Sources"] --> L["Loader"] --> R["Raw schema"]
    subgraph W["Warehouse storage + compute"]
        R --> C["Typed staging"] --> F["Facts + dimensions"]
        F --> M["Marts / metrics"] --> G{"Quality gate"}
    end
    G -->|pass| P["Published relations"] --> V["SQL / BI / API"]
    D["SQL models / dbt"] -. "logic + dependencies + checks" .-> C
    D -.-> F
```

## Phần cần học

| Concept | Câu hỏi thiết kế |
| --- | --- |
| OLTP và analytics | Workload giao dịch/phân tích khác nhau ra sao; extract ảnh hưởng source thế nào? |
| Raw/staging/core/mart | Mỗi lớp nhận/trả gì; đâu là boundary logic, đâu là bảng/view thực? |
| Fact/dimension/grain | Một dòng đo sự kiện/trạng thái nào; dimension có unique theo key/as-of không? |
| History | Cần current state, effective-time history hay biết thông tin đã tới lúc nào? |
| Publish/serving | Consumer đọc version nào; gate fail thì giữ trạng thái nào? |
| Workload/cost/access | Queries nào, concurrency/freshness nào, ai được đọc gì? |

Đọc trọng tâm: [Modeling theo câu hỏi](01_modeling_for_questions.md).

## Case và cách dùng: net sales theo ngày/kênh

Load orders/items/refunds vào raw schema. Từ raw tạo typed staging, tổng hợp refund theo line trước JOIN, tạo line/order models rồi aggregate theo ngày/kênh/currency. Đối soát key, số tiền và thời gian trước publish. BI đọc mart đã duyệt; không tự JOIN lại raw facts có nhiều dòng mỗi order.

## Các đánh đổi cần hiểu

- ELT đặt business cleaning/modeling sau load, trên compute của target phân tích; loader vẫn xử lý transport/schema envelope và trường không được phép lưu.
- Các lớp có thể là schemas, tables hoặc views trên một nền tảng; không mặc định nhiều services hoặc full copies.
- dbt tổ chức logic/dependencies/tests; target engine thực thi. dbt không thay source connector hoặc storage.
- Warehouse không bắt buộc lake/object-storage layer đứng trước; chọn theo ingestion, retention, cost và recovery.
- Dùng star schema khi phù hợp; không ép mọi nguồn hoặc mọi lớp thành star schema.

[dbt models](https://docs.getdbt.com/docs/build/models) mô tả phần transform của ELT. [BigQuery overview](https://docs.cloud.google.com/bigquery/docs/introduction) và [Snowflake architecture](https://docs.snowflake.com/en/user-guide/intro-key-concepts) là hai ví dụ nền tảng, không phải yêu cầu học cả hai.

## Đọc theo quyết định

1. [Dùng fact, dimension và snapshot cho câu hỏi nào?](01_modeling_for_questions.md)
2. [Khi nào cần bridge, chiều dùng chung và hai trục thời gian?](02_shared_dimensions_and_history.md)
3. [Star Schema, Snowflake, Galaxy hay One Big Table (OBT)?](03_star_snowflake_galaxy_and_obt.md)
4. [Hai trục thời gian khi nguồn đính chính lịch sử](04_bitemporal_corrections.md)
5. [OLTP vs OLAP, Row vs Columnar, Indexing & Partitioning vs Sharding](05_oltp_olap_row_columnar_indexing.md)

## Khi nào đã hiểu?

Bạn truy metric từ mart về fact, staging và source batch; giải thích nơi chạy SQL, tránh JOIN nhân tiền, giữ lịch sử cần thiết và điều kiện publish. Thay tên warehouse không làm mất các trách nhiệm đó.

Nguồn công nghệ đối chiếu ngày **26/10/2026**.

[Tra cứu lớp lưu trữ](../../README.md).
