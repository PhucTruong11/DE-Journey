# Modeling xuất phát từ câu hỏi và grain

**Input:** focus question, metric definition, source coverage và time policy. **Output:** models có grain, keys, relationships, business rules và điều kiện sử dụng rõ.

## Đi từ câu hỏi đến model

| Câu hỏi cần phục vụ | Model/concept phù hợp | Điểm phải bảo vệ |
| --- | --- | --- |
| Sales/refund theo kênh/ngày | Transaction facts → order/day mart | Line, payment và refund có grain khác nhau |
| Tồn kho cuối ngày | Periodic snapshot | Một SKU/kho/ngày; không cộng balances nhiều ngày thành tồn hiện tại |
| Giao hàng qua các mốc | Accumulating snapshot hoặc lifecycle model | Một shipment/process; milestones và records tới muộn |
| Phân tích theo customer/product | Dimensions | Unique key, unknown-member policy, current hay as-of lookup |

Grain mô tả sự kiện/trạng thái một dòng ghi nhận; khóa nhận diện dòng trong scope đó. ID unique chưa tự giải thích nghiệp vụ. [Kimball · Fact Tables](https://www.kimballgroup.com/2008/11/fact-tables/) là nguồn nền tảng về grain và các loại fact.

## Facts, dimensions và marts

- **Fact:** số đo/sự kiện đúng grain, chẳng hạn một line bán hàng. Không cộng lặp order amount như số đo từng line.
- **Dimension:** ngữ cảnh để lọc/nhóm; JOIN cần xác nhận cardinality và thời điểm hiệu lực.
- **Mart:** model phục vụ nhóm câu hỏi, chi tiết hoặc aggregate; giữ tử số/mẫu số để tính tỷ lệ đúng scope.
- **Metric:** công thức, population, filters, unit, currency, time basis, as-of và owner. Tên `revenue` không thay metric contract.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Items: một line"] --> IL["Line fact"]
    R["Refunds: một giao dịch"] --> RL["Tổng refund / line"] --> IL
    O["Orders: một đơn"] --> IL
    IL --> IO["Tổng items / order"]
    P["Payments: một giao dịch"] --> PO["Tổng payments / order"]
    IO --> OM["Order model"]
    PO --> OM
    OM --> DM["Day x channel x currency mart"]
```

## Case: vì sao JOIN đúng tên khóa vẫn sai sales?

Một order có 2 items và 2 payments; JOIN thô theo order tạo 4 dòng. Cách dùng model là tổng hợp payments về một dòng/order, tính items/refunds đúng line grain rồi tổng hợp về order trước khi ghép. Payment collected và sales là hai measures riêng. Model phục vụ giữ cả lineage và các thành phần cần đối soát.

## JOIN và aggregation

| Quyết định | Điều phải chứng minh |
| --- | --- |
| Business key/scope | Order ID unique toàn hệ thống hay chỉ trong shop/tenant? |
| Cardinality | 1:1, N:1 hay N:M; lookup có unique ở thời điểm cần không? |
| Missing match | Unknown, quarantine hay hold; số tiền/coverage ảnh hưởng là gì? |
| Kết hợp facts | Tổng hợp mỗi phía về grain chung nếu raw join gây fan-out |
| Aggregation | Chỉ cộng measures có tính cộng phù hợp dimensions/time/currency |

`LEFT JOIN` không ngăn phía phải có nhiều matches. `SUM(DISTINCT amount)` không sửa grain: hai giao dịch khác nhau có thể cùng tiền. [Kimball · Multipass SQL](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/multipass-sql/) giải thích kết hợp facts sau tổng hợp phù hợp.

## History và SCD: chỉ giữ điều câu hỏi cần

| Nhu cầu | Cách tổ chức | Hạn chế |
| --- | --- | --- |
| Thuộc tính hiện tại | SCD Type 1/current-state overwrite | Không tái tạo thuộc tính cũ từ bảng này |
| Thuộc tính có hiệu lực lúc giao dịch | SCD Type 2: versions, valid-from/to và surrogate key phù hợp | Khoảng hiệu lực/lookup không tạo nhiều matches ngoài ý muốn |
| Trạng thái cuối mỗi kỳ | Periodic snapshots | Chốt cutoff, missing snapshot và late corrections |
| Thông tin đã có tại thời điểm báo cáo | Recorded/load-time history hoặc version/as-of policy | Effective time khác thời điểm hệ thống biết thông tin |

Table time travel là trạng thái lưu trữ; SCD mô hình hóa history nghiệp vụ. Chúng không thay nhau. Refund muộn restate ngày đơn cũ nếu metric dùng original-order date: đó là time policy đã chốt.

## Điều kiện hiểu đủ để thiết kế

Bạn mô tả mỗi bảng bằng một câu grain; chỉ ra key scope/JOIN cardinality; giải thích metric cộng theo trục nào; chọn current/history vì một câu hỏi cụ thể. Model phù hợp khi vừa trả lời câu hỏi vừa truy vết/đối soát được, không chỉ vì tên bắt đầu bằng `fct_` hoặc `dim_`.

[Tiếp theo · dimension dùng chung, phân bổ và sửa lịch sử](02_shared_dimensions_and_history.md) · [Kho dữ liệu](README.md).
