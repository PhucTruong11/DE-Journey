# 01 · Metric, grain và source contract

Đầu vào: focus question và mô tả nguồn nghiệp vụ.
Đầu ra: metric spec, grain/JOIN map và source contract cho thiết kế DE.

## Grain trước, key sau

Grain là câu mô tả một dòng ghi nhận điều gì trong nghiệp vụ.
Key nhận diện dòng đó trong scope đã chọn; một tên cột ID không tự giải thích grain.
Cần phân biệt grain của source record, fact và mart.
[Kimball · Fact Tables](https://www.kimballgroup.com/2008/11/fact-tables/) mô tả grain và các loại fact.

| Dataset | Một dòng đại diện | Key ví dụ trong một shop | Quan hệ cần hiểu |
| --- | --- | --- | --- |
| Orders | Một đơn | order_id | Một order có nhiều items và payments |
| Order items | Một dòng hàng trong đơn | line_id | N:1 với orders |
| Payments | Một giao dịch thu | payment_id | N:1 với orders |
| Refunds | Một giao dịch hoàn | refund_id | N:1 với line |
| Order fact | Một đơn sau khi tổng hợp các measure phù hợp | order_id | Không lặp order_total xuống line để cộng |
| Daily mart | Một ngày đặt đơn × channel × currency | Ba dimensions tương ứng | Dùng cho query theo ngày/kênh |

Trong hệ thống nhiều shop/tenant, key có thể cần shop_id và các business IDs tương ứng.
Uniqueness trong một lát cắt hiện tại không tự chứng minh identity dài hạn.

## Metric contract

| Thuộc tính | Ý nghĩa | Ví dụ tham chiếu |
| --- | --- | --- |
| Definition | Công thức và sự kiện được đo | Net sales = sales trước refund − refund thành công |
| Population | Tập đối tượng đủ điều kiện | Orders completed, loại canceled theo rule |
| Unit | Tiền tệ, đơn vị nhỏ nhất và precision | VND integer hoặc DECIMAL theo engine |
| Time basis | Timestamp nghiệp vụ dùng để nhóm | Ngày đặt đơn theo timezone contract |
| Exclusions | Thuế, phí, trạng thái và record bị loại | Không VAT/phí ship trong metric mẫu |
| As-of | Dữ liệu được biết/có hiệu lực tới mốc nào | Source version đã update và được nhận trước cutoff |
| Owner/version | Ai duyệt và thay đổi nghĩa metric thế nào | Finance owner; metric version |

Refund theo ngày hoàn tiền khác refund gắn lại ngày đơn gốc.
Cách thứ hai có thể làm số của ngày cũ thay đổi khi refund tới muộn.
Payments là measure thu tiền riêng; không cộng thêm vào sales.

## Các loại số đo

| Loại | Cách tổng hợp cần lưu ý |
| --- | --- |
| Additive measure | Cộng được trên các dimensions hợp lệ khi cùng unit/scope |
| Semi-additive balance | Có thể cộng theo entity/location nhưng thường không cộng qua thời gian |
| Ratio | Tính lại từ tổng numerator và denominator, không mặc định AVG các tỷ lệ |
| Distinct count | Distinct theo từng ngày chưa cộng được thành distinct cả kỳ |

AOV tổng phải tính từ tổng sales và tổng orders trong cùng scope.
Một inventory balance cuối ngày không phải một dòng doanh thu phát sinh trong ngày.

## JOIN cardinality

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Items: nhiều dòng / order"] --> IA["Aggregate / order"]
    P["Payments: nhiều dòng / order"] --> PA["Aggregate / order"]
    IA --> J["JOIN ở grain một dòng / order"]
    PA --> J
    J --> M["Order fact với hai measure riêng"]
```

Hai bảng cùng có order_id không có nghĩa JOIN trực tiếp là an toàn.
Items × payments có thể nhân số tiền theo số dòng ở phía còn lại.
SUM(DISTINCT amount) khử giá trị bằng nhau, không sửa được cardinality.
[Kimball · Multipass SQL](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/multipass-sql/) giải thích nguyên tắc tổng hợp facts trước khi kết hợp.

## Source contract

| Nhóm | Nội dung kiến trúc cần biết |
| --- | --- |
| Schema | Fields, types, optionality, enums và compatibility policy |
| Identity | Business key, uniqueness scope và reference semantics |
| Change | Insert/update/delete, source sequence/version và lịch sử sẵn có |
| Time | Business time, source update time, extract time và load time |
| Completeness | Coverage, lịch nguồn, late arrivals và tín hiệu batch hoàn tất |
| Ownership/access | Owner, quyền đọc, PII cần thiết và retention |

Source chỉ giữ current state không tự trả lời được mọi câu hỏi lịch sử.
Source_updated_at và loaded_at trả lời hai câu hỏi khác nhau về version và thời điểm hệ thống biết dữ liệu.

## Failure concepts và ranh giới hiểu đúng

JOIN sai grain có thể tạo bảng đầy đủ key nhưng phình số tiền.
Dùng profile hiện tại cho phân khúc lịch sử có thể đưa thông tin tương lai vào báo cáo.
Cộng nhiều currencies hoặc đổi time basis mà giữ cùng tên metric làm mất nghĩa đối soát.
Contract cần cho biết hai kết quả khác nhau do input/as-of hay do logic/metric version thay đổi.
Xem [ba domain và cách chốt mẫu số](02_business_domains.md) hoặc đi vào [kiến trúc và đầu vào, đầu ra từng bước](../../04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md).
