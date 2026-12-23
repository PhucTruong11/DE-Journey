# 05 · Modeling → serving → insight có bằng chứng

Đầu vào: typed data/current state đã đạt checks, grain map và metric contract.
Đầu ra: core models, business marts và data product có nghĩa, quyền và freshness rõ.

## Modeling trả lời câu hỏi gì?

Clean chuẩn hóa representation và source state.
Modeling tổ chức dữ liệu theo sự kiện, ngữ cảnh và phép đo mà consumer cần dùng lại.
Tên bảng “Gold” không thay cho grain statement hoặc định nghĩa metric.

| Concept | Bài toán phù hợp | Grain/ranh giới |
| --- | --- | --- |
| Transaction fact | Sales line, payment hoặc refund | Một sự kiện/đo lường đúng grain |
| Periodic snapshot | Tồn kho, balance cuối ngày | Một entity/location/kỳ; không cộng balance qua thời gian tùy ý |
| Accumulating snapshot | Shipment hoặc tiến trình có nhiều milestone | Một đối tượng/quy trình được cập nhật |
| Dimension | Product, customer, channel | Ngữ cảnh và key lookup rõ |
| SCD/history | Cần thuộc tính tại thời điểm nghiệp vụ trước đây | Khoảng hiệu lực, as-of JOIN và overlap policy |
| Mart/metric layer | Query lặp lại theo date/channel/cohort | Grain phục vụ, numerator/denominator và time basis |

[Kimball · Fact Tables](https://www.kimballgroup.com/2008/11/fact-tables/) phân biệt các loại fact theo quá trình ghi nhận.
Star schema tổ chức facts/dimensions; Bronze/Silver/Gold tổ chức mức hoàn thiện dữ liệu.
Một hệ thống có thể dùng cả hai cách nhìn mà không cần thêm services cho từng tên lớp.

## Sales architecture: tổng hợp trước khi ghép

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Refund transactions"] --> RA["Refund total / line"]
    I["Typed order items"] --> F["Line fact"]
    RA --> F
    O["Orders: date + channel + status"] --> F
    F --> OA["Item measures / order"]
    P["Payment transactions"] --> PA["Payment total / order"]
    OA --> OF["Order fact"]
    PA --> OF
    OF --> D["Day × channel × currency mart"]
    D --> G{"Reconciliation + publish"}
    G --> S["SQL / BI / API consumer"]
```

Refunds được tổng hợp về line trước khi ghép với items.
Items và payments được tổng hợp riêng về order rồi mới kết hợp các measure.
LEFT JOIN giữ phía gốc theo policy; nó không tự bảo vệ fan-out nếu phía ghép chưa unique.
[Kimball · Multipass SQL](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/multipass-sql/) mô tả nguyên tắc kết hợp facts ở grain chung.

## Layer input/output

| Layer | Input | Output | Nghĩa cần bảo vệ |
| --- | --- | --- | --- |
| Staging/current state | Raw + source-state rules | Types, keys và records hiện hành | Không âm thầm đổi source identity hoặc unit |
| Core facts/dimensions | Dữ liệu chuẩn + lịch sử/ngữ cảnh | Measurement events và descriptive context | Grain, relationships và effective time |
| Business mart | Core + metric contract | Aggregate/metric phục vụ câu hỏi | Filters, denominator, currency và as-of |
| Published relation | Candidate + quality results | Version được consumer sử dụng | Completeness, schema và consistency boundary |

## SQL modeling và transformation framework

SQL biểu đạt JOIN, aggregate, window, allocation và as-of rules trên engine.
[dbt](../../01_dbt/manual/README.md) tổ chức models, dependencies, tests và tài liệu qua adapter tương ứng.
Compute vẫn do DuckDB, warehouse, Spark SQL hoặc engine được hỗ trợ thực thi.
[Spark](../../02_Spark/manual/README.md) và [Databricks](../../04_Databricks/manual/README.md) phù hợp các kiến trúc xử lý lớn/lakehouse theo yêu cầu workload.
Không bắt buộc mọi logical layer là một physical table; view/table/incremental materialization có tradeoffs riêng.
Nguồn: [dbt models](https://docs.getdbt.com/docs/build/models).

## Serving là consumer contract

Serving có thể là SQL relation, BI, API hoặc dataset cho hệ thống khác.
Consumer cần biết grain, metric version, as-of/freshness, exclusions và quyền đọc.
Query từ mart vẫn phải tuân theo nghĩa của measure:

| Measure | Cách dùng đúng |
| --- | --- |
| Sales cùng currency/scope | SUM theo dimensions được phép |
| AOV | SUM(sales) / SUM(orders) trong cùng population |
| Conversion | Tổng numerator / tổng denominator, cùng eligibility |
| Distinct customers | Deduplicate ở phạm vi query, không cộng daily distinct một cách máy móc |
| Inventory balance | Chọn snapshot/as-of đúng, không SUM balances của nhiều ngày thành tồn hiện tại |

Publish cần cơ chế làm consumer thấy release hoàn chỉnh.
DB transaction, view/reference switch và table-format commit có semantics khác nhau; phụ thuộc engine và deployment.
Giữ release cũ khi candidate fail phải đi cùng freshness/as-of label để consumer biết dữ liệu đang cũ.

## Insight ở cuối flow

| Thành phần | Vai trò |
| --- | --- |
| Observation | Điều đo được, cùng baseline/scope/denominator |
| Evidence | Query, model, input/release và metric version |
| Implication | Kết quả liên quan decision thế nào |
| Hypothesis | Cơ chế giải thích còn cần kiểm chứng |
| Action/follow-up | Bước tiếp, owner và cách đánh giá |

Decomposition giải thích phần đóng góp số học; không tự chứng minh nguyên nhân.
Một pipeline có thể cung cấp dữ liệu đáng tin cho phân tích nhưng không đủ nguồn để kết luận conversion hoặc tác động campaign.

## Ranh giới hiểu đúng

Grain, additive behavior và history policy quyết định model trước tên công nghệ.
Metric version và release context phải giữ đủ để phân biệt đổi input với đổi định nghĩa.
Tiếp: [06 · Metadata, quality và operations](06_metadata_quality_operations.md).

[Áp dụng vào cây KPI](../../../00_Business_And_Insight/manual/03_metric_tree_and_unit_economics.md) · [Đưa chỉ số lên BI](../../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md).
