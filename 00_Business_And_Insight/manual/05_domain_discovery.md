# 05 · Nghiên cứu domain trước khi thiết kế pipeline

Hai công ty cùng bán laptop. Bên sở hữu hàng cần biết nên nhập thêm mẫu nào. Sàn kết nối người mua với nhiều nhà bán cần biết gian hàng nào có đơn không được xác nhận. Cả hai đều có bảng `orders`, nhưng chỉ bên thứ nhất có thể trả lời câu hỏi nhập hàng bằng cách nối đơn với tồn kho thuộc quyền kiểm soát của mình.

**Domain là phạm vi nghiệp vụ có đối tượng, quy tắc và người chịu trách nhiệm cụ thể.** Ngành chỉ là điểm bắt đầu. Cùng một công ty, bộ phận kinh doanh, vận hành và chăm sóc khách hàng có thể dùng ba mốc khác nhau để nói một đơn “xong”.

## 1. Tìm hiểu ai tạo giá trị và ai gánh hậu quả

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Công ty cung cấp gì, cho ai?"] --> B["Ai trả tiền, ai giữ hàng, ai chịu phí khi lỗi?"]
  B --> C["Một quyết định có người chịu trách nhiệm và hạn chót"]
  C --> D["Theo dấu một trường hợp thật và một ngoại lệ"]
  D --> E["Định nghĩa, grain, đồng hồ và nguồn chuẩn"]
  E --> F{"Hai bên giải thích được chênh lệch?"}
  F -->|Chưa| D
  F -->|Có| G["Chọn tín hiệu, thước đo bảo vệ và mức trễ"]
  G --> H["Thiết kế pipeline và phép đối soát"]
  H --> I["Đọc lại kết quả với người sử dụng"]
  I -.-> C
```

| Điều cần biết | Hỏi ai, xem gì | Điều có thể làm đổi thiết kế |
| --- | --- | --- |
| Cách tạo giá trị | Chủ sản phẩm, bảng giá, hợp đồng dịch vụ | Thu phí theo ghế, theo giao dịch hay theo lượng dùng sẽ cho các đơn vị đo khác nhau |
| Người thực sự có thể hành động | Người duyệt ngân sách, trưởng ca, quản lý tồn | Nếu 16:30 đã khóa điều xe, báo cáo 17:00 chỉ giúp ca sau |
| Vòng đời đối tượng | Người trực tiếp thao tác, lịch sử thay đổi trạng thái | Có giao từng phần, trả một phần, mở lại sau khi đóng hay không? |
| Nguồn chuẩn theo từng phát biểu | Người sở hữu đơn, kho, cổng thanh toán | Một đơn giao xong có thể vẫn chờ đối soát tiền |
| Chi phí sai | Người xử lý khiếu nại và người duyệt quyết định | Cảnh báo nhầm tốn một cuộc gọi. Chuyển nhầm tiền cần quy trình khác |
| Phạm vi được dùng | Chủ dữ liệu, quản trị truy cập, người nhận báo cáo | Đội phân tích cần vùng giao hàng, có thể loại địa chỉ chi tiết trước load |
| Dấu hiệu gây hiểu lầm | Người xử lý ngoại lệ, lịch chiến dịch, nhật ký thay đổi | Đổi cách ghi event, thay nguồn đơn hoặc thêm thị trường có thể tạo bước nhảy giả |

Nguồn công khai cho biết công ty **định nghĩa** một chỉ số thế nào tại kỳ công bố. Để áp dụng vào dự án, kiểm thêm chính sách đang hiệu lực, hợp đồng dữ liệu và một số giao dịch đã được chủ nghiệp vụ xác nhận. Ghi riêng giả định còn mở, người xác nhận và quyết định nào phải chờ.

## 2. Theo dấu một đơn qua nhiều bộ phận

Ví dụ nội bộ giả lập, giờ Việt Nam. O17 có hai dòng. Khách trả đủ lúc 09:00 ngày 10/05. Kho xuất L1 ngày 11 và L2 ngày 12. Khách nhận L1 ngày 12 và L2 ngày 14. Ngày 16, khách trả một phần L1. Kho nhận lại ngày 18. Cổng thanh toán xác nhận hoàn ngày 20.

| Người hỏi | Câu hỏi có thể kiểm | Hạt dữ liệu cần giữ | Mốc trả lời |
| --- | --- | --- | --- |
| Kinh doanh | Có bao nhiêu đơn mới đã thu đủ tiền? | Đơn × lần đạt điều kiện thu đủ đầu tiên | 10/05, tính O17 một lần |
| Kho | Dòng nào đã rời kho trước hạn? | Dòng × lần xuất × số lượng | 11 và 12/05, cần thêm hạn xuất |
| Chăm sóc khách | Khi nào khách nhận đủ? | Dòng × lần giao thành công | 14/05 sau khi xác minh đủ lượng |
| Quản lý tồn | Hàng trả đã bán tiếp được chưa? | Lần nhận trả × SKU × kết quả kiểm hàng | 18/05 mới chứng minh đã nhận, còn thiếu kiểm định |
| Đối soát | Khoản hoàn thành công thuộc ngày nào? | Giao dịch hoàn × lần cập nhật trạng thái | 20/05 theo ngày xác nhận |

Nếu nguồn chỉ có `orders.updated_at = 20/05` và trạng thái cuối, DE không thể suy ra ngày nhận đủ. Cần lịch sử sự kiện, ảnh chụp có độ phân giải phù hợp hoặc nguồn bổ sung. Bắt đầu thu thay đổi hôm nay cũng không phục hồi tự động lịch sử đã mất.

**Khi hai phòng ban tranh luận số nào đúng**, chọn một ngày, một phiên bản và một tập ID. Chia ID thành chung hai bên, chỉ bên trái và chỉ bên phải. Với nhóm chung, so mốc, tiền, trạng thái và quy tắc loại trừ. Chỉ thống nhất tên KPI khi hai bên đang nói về cùng một phát biểu. Nếu mục tiêu khác nhau, đặt tên riêng như `paid_orders_by_paid_day` và `fully_delivered_orders_by_delivery_day`.

## 3. Biến quan sát thành insight có giới hạn

Giả sử số đơn giao đủ trước hạn giảm từ 90/100 xuống 80/100 giữa hai tuần cùng cách đo. Trưởng vận hành tính tăng xe. Số liệu dưới đây giả định đã kiểm đủ nguồn và dùng hạn cam kết ban đầu.

| Đơn theo trạng thái lúc đến hạn | Tuần trước | Tuần này | Chênh lệch |
| --- | ---: | ---: | ---: |
| Đã giao đủ | 90 | 80 | −10 |
| Chưa xuất đủ khỏi kho | 4 | 14 | +10 |
| Đã xuất đủ nhưng chưa giao đủ | 6 | 6 | 0 |
| Tổng đơn đến hạn | 100 | 100 | 0 |

**Quan sát** là mức đúng hạn giảm 10 điểm phần trăm. **Insight dùng để phân công điều tra** là toàn bộ chênh lệch ròng nằm ở nhóm chưa xuất đủ. Ưu tiên kiểm hàng chờ đóng gói, thiếu tồn và giờ ghi nhận xuất ở kho. Chưa đủ bằng chứng để kết luận mua thêm xe sẽ cải thiện tỷ lệ.

Trước khi hành động, so cùng kho, cùng nhóm hàng và ca. Nếu máy quét xuất kho đồng bộ trễ, đối chiếu với biên bản bàn giao trước khi quy lỗi cho kho. Nếu muốn thử tăng nhân sự đóng gói, chốt cách so sánh, theo dõi tỷ lệ xuất đủ trước giờ cắt, đồng thời giám sát chi phí mỗi đơn và tỷ lệ đóng sai. Xem [chẩn đoán và kiểm tác động](04_diagnosis_and_experiments.md).

**Hệ quả cho pipeline.** Chỉ lưu `delivered_at` sẽ phát hiện chỉ số giảm nhưng không phân biệt được hai nhóm gây trễ. Cần số lượng cam kết, các lần xuất và giao, mốc ghi nhận, phiên bản hạn hẹn và bằng chứng nguồn đầy đủ. Khi dữ liệu thiếu phải có nhóm “chưa xác định” riêng.

## 4. Bản chốt yêu cầu trước khi chọn công nghệ

Ví dụ đã điền cho trưởng kho. Có thể dùng cấu trúc này khi đổi dự án.

| Nội dung | Quyết định thiết kế |
| --- | --- |
| Ai, làm gì, trước khi nào | Trưởng kho điều người sang đóng gói trước 16:30. Cần danh sách lúc 16:15 giờ Việt Nam |
| Tín hiệu | Đơn có hạn xuất đến 17:00 hôm nay, còn ít nhất một dòng chưa xuất đủ tại mốc đọc |
| Phạm vi | Từng kho × đơn × dòng. So với phân bổ của kho đó. Loại số lượng hủy đã xác nhận trước mốc |
| Nguồn | Cam kết từ hệ đơn, phân bổ và lần xuất từ kho. Kiểm mã kho và mã dòng, loại lần gửi lặp theo ID |
| Ngưỡng hành động | Một người xử lý 12 kiện trong thời gian còn lại theo giả định của ca. Nếu còn 45 kiện và có 3 người, thiếu công suất 9 kiện. Cần thêm ít nhất 1 người nếu có thể chia việc |
| Biên diễn giải | Đếm kiện theo mã đóng gói sau khi nhóm dòng. Chưa có ánh xạ dòng sang kiện thì chỉ báo số dòng còn thiếu |
| Khi lỗi | Dữ liệu quét cũ hơn 5 phút hoặc thiếu một kho thì gắn trạng thái chưa đủ, trưởng ca xác minh tại chỗ |
| Đo lại | Tỷ lệ xuất đủ trước hạn, chi phí và tỷ lệ đóng sai. Lưu cả danh sách tại 16:15 lẫn kết quả cuối ngày |

Các quy tắc và số trong bài là giả định minh họa. Cách đi từ quy trình đến grain, dimension và fact dựa trên [bốn bước mô hình hóa của Kimball](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/).

[Đọc ba cặp công ty và bộ phận](../cases/same_data_different_decisions.md) · [Chọn stack theo yêu cầu đã chốt](../../05_System_Design_And_Ops/manual/06_selecting_a_stack.md) · [Mục lục nghiệp vụ](../README.md)
