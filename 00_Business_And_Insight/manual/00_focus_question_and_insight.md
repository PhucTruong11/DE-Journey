# 00 · Focus question và insight trong thiết kế DE

Đầu vào: business context, stakeholder và một nhu cầu thông tin.
Đầu ra: question brief làm căn cứ cho metric, grain, source và architecture.

## Vai trò trước thiết kế hệ thống

DE cần biết dữ liệu phục vụ ai và quyết định gì trước khi chọn loader, storage hay engine.
Một yêu cầu như “có dashboard bán hàng” chưa đủ để chốt dữ liệu hoặc freshness.
Question brief nối yêu cầu nghiệp vụ với các điều kiện kỹ thuật có thể xác định.

| Concept | Ý nghĩa với DE | Artifact |
| --- | --- | --- |
| Business context | Sản phẩm, khách hàng, cách tạo giá trị và vòng đời nghiệp vụ | Process map, entities và events |
| Stakeholder/decision | Ai dùng kết quả, có thể hành động gì, thời hạn nào | Decision owner và các lựa chọn |
| Focus question | Đối tượng, metric, kỳ quan sát và baseline cần trả lời | Câu hỏi chính có phạm vi |
| Insight cần tìm | Thông tin có thể thay đổi lựa chọn, chưa phải kết quả | Giả thuyết và dữ liệu cần kiểm chứng |
| Insight có bằng chứng | Observation đáng tin, ý nghĩa, giới hạn và bước tiếp | Evidence có query/release/metric version |
| Technical requirement | Dữ liệu phải có, đúng và mới đến đâu | Source, coverage, freshness, access và recovery needs |

## Ví dụ thiết kế: doanh thu theo kênh

Yêu cầu: net sales hai kỳ 28 ngày đủ thay đổi thế nào theo channel để Sales chọn phần cần điều tra.
Finance xác nhận metric; DE xác định nguồn, grain và khả năng tái tạo số liệu.
Đây là một nhu cầu thông tin; chưa có bằng chứng rằng campaign hay trải nghiệm khách hàng là nguyên nhân.

| Thành phần brief | Thiết kế tương ứng |
| --- | --- |
| Đối tượng | Một shop, các orders thuộc trạng thái hợp lệ |
| Thời gian | Hai kỳ đủ, timezone và mốc as-of thống nhất |
| Metric | Sales trước refund, refund, net sales và orders |
| Phân khúc | Channel tại thời điểm nghiệp vụ đã chốt |
| Giả thuyết nghiệp vụ | Ít orders, giá trị đơn thấp, refund tăng hoặc mix thay đổi |
| Giả thuyết dữ liệu | Thiếu nguồn, nguồn sửa lịch sử hoặc mapping channel thay đổi |
| Quyết định | Chọn channel/ngày cần điều tra trước |
| Giới hạn | Orders không đủ để kết luận conversion hoặc tác động campaign |

## Từ question sang nhu cầu hệ thống

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
    B["Business decision"] --> Q["Focus question + scope"]
    Q --> H["Thông tin cần có + giả thuyết"]
    H --> C["Metric + grain + time contract"]
    C --> S["Source có đủ dữ liệu và lịch sử?"]
    S --> A["Architecture + freshness + recovery"]
    A --> P["Published evidence"]
    P --> I["Insight với giới hạn rõ"]
    I -. "điều chỉnh nhu cầu" .-> Q
```

Một báo cáo đầu ngày có thể cần batch trước 08:00.
Một quyết định vận hành trong vài phút có thể yêu cầu nhịp nhận/xử lý khác.
Freshness bắt nguồn từ thời hạn hành động, không chỉ từ khả năng chạy nhanh của công nghệ.

## Input/output của discovery

| Input | Xử lý tư duy | Output |
| --- | --- | --- |
| Business process | Xác định sự kiện, trạng thái và actor | Entity/event map |
| Câu hỏi từ stakeholder | Chốt scope, baseline và decision | Focus question |
| Danh sách nguồn | Kiểm tra khả năng trả lời và khoảng trống | Source inventory ban đầu |
| Giới hạn truy cập/chi phí | Đối chiếu nhu cầu và khả năng tiếp nhận | Constraints cho architecture |
| Yêu cầu thời gian | Phân biệt deadline quyết định và độ trễ nguồn | Freshness/completeness target |

Discovery không mặc định raw có thể giữ mọi trường hoặc giữ vô hạn.
Khả năng truy cập, retention và dữ liệu tối thiểu cần thiết là một phần thiết kế.

## Các quyết định còn phải chốt

| Quyết định | Vì sao ảnh hưởng architecture |
| --- | --- |
| Revenue là đơn đặt, đã thu hay đã giao? | Đổi source, trạng thái và time basis |
| Refund gắn ngày nào? | Đổi mart và phạm vi lịch sử bị tính lại |
| Source giữ lịch sử hay chỉ current state? | Đổi khả năng trả lời as-of và chiến lược lưu |
| Ai phê duyệt metric? | Đổi ownership và quy trình thay contract |
| Dữ liệu thiếu thì hold hay publish có nhãn? | Đổi quality gate và consumer contract |

## Failure concepts

Scope mơ hồ khiến các nhóm triển khai metric khác nhau dù cùng tên.
Chọn stack trước question có thể làm tăng thành phần mà chưa tăng khả năng trả lời.
Kết luận nguyên nhân sớm khiến hệ thống chỉ thu thập bằng chứng ủng hộ một giả thuyết.
Không có source coverage có thể làm biến động ingestion bị hiểu thành biến động doanh nghiệp.

## Ranh giới hiểu đúng

Business question xác định thông tin cần có; technical requirement mô tả cách hệ thống bảo đảm thông tin đó.
Observation, hypothesis và causal conclusion có mức bằng chứng khác nhau.
DE có thể xây đúng data product mà không có nhiệm vụ tự quyết định hành động kinh doanh.
Xem [ba quyết định và phép tính theo domain](02_business_domains.md) sau khi đọc về grain. Đối chiếu 14/12/2026 với [quy trình thiết kế bốn bước của Kimball](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/).

Tiếp: [01 · Metric, grain và contract](01_metrics_grain_contract.md).
