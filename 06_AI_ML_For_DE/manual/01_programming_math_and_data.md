# 01 · Từ bản ghi nghiệp vụ đến đầu vào của mô hình

Giả sử lúc vừa đặt phòng, khách sạn cần ước lượng rủi ro hủy. Một mẫu là **một booking tại một lần dự đoán**. Trước khi chọn thuật toán, cần chứng minh có thể dựng lại mẫu ấy với đúng dữ liệu từng biết vào lúc đó.

## 1A · Lập trình vừa đủ cho DE

| Kiến thức | Áp dụng | Lỗi cần ngăn |
| --- | --- | --- |
| Kiểu, hàm và iterator Python | Tách đọc từng lô, chuẩn hóa, tính đặc trưng và ghi kết quả | Nạp cả lịch sử vào bộ nhớ hoặc ngầm dùng giờ máy khi replay |
| OOP và interface | Một bộ đọc cung cấp lô theo khoảng thời gian. Một bộ biến đổi nhận bảng cùng cấu hình, trả về cột đã định kiểu | Thay nguồn làm đổi cả logic tính chỉ số |
| Dictionary, set, hàng đợi | Tra khóa, kiểm ID trùng trong lô, giới hạn số yêu cầu chờ | Set trong RAM không nhớ lần chạy trước. Phải có dấu vết bền vững |
| Sắp xếp và độ phức tạp | Sắp theo entity và thời gian để tính cửa sổ. Đo số dòng của khóa lớn nhất | Quét lại toàn bộ lịch sử cho từng booking làm chi phí tăng theo tích hai tập |
| Git và môi trường | Gắn phiên bản code, danh sách cột, quy tắc nhãn, môi trường và snapshot dữ liệu | Hai lần chạy cùng commit nhưng khác tập đầu vào |

Xem [Python cho ELT](../../01_Foundation/01_Python/manual/README.md), [JOIN và cardinality](../../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) và [Git](../../01_Foundation/04_Git/manual/README.md).

## 1B · Toán qua một booking

Nếu cần học lại từ gốc, bắt đầu với [logic và hàm số](math/00_logic_functions.md) rồi theo [lịch tự học](../vinuni/README.md) để đi qua đại số, xác suất, thống kê và gradient.

Một **scalar** là một số, chẳng hạn 14 ngày từ lúc đặt tới lúc nhận phòng. Vector `x = [14, 2, 1]` gồm số ngày chờ, số đêm và số lần hủy trước đó. Xếp 500 dòng giống cấu trúc này thành ma trận `X` có shape `(500, 3)`. Nhãn `y` có 500 giá trị sau khi quan sát đủ. Giữ bảng khóa bên cạnh để lần từ dự đoán về booking.

Với trọng số minh họa `w = [0.05, −0.2, 0.7]` và hệ số chặn `b = −1`, tích vô hướng cộng hệ số chặn cho `z = 14×0,05 + 2×(−0,2) + 1×0,7 − 1 = 0`. Hàm sigmoid `1 / (1 + exp(−z))` đưa z về 0,5. Đổi nhầm số đêm và số lần hủy làm z thành 0,9, đầu ra khoảng 0,711. Shape và kiểu dữ liệu vẫn đúng. Phải kiểm **thứ tự và ý nghĩa từng cột**.

| Khái niệm | Ví dụ ngắn | Hệ quả thiết kế |
| --- | --- | --- |
| Xác suất có điều kiện | 20/100 booking của một kênh hủy, toàn khách sạn 30/300 | Tỷ lệ theo kênh 20% khác mức chung 10%. Kiểm phân phối từng kênh |
| Kỳ vọng | Hai booking có xác suất hủy 0,2 và 0,5, kỳ vọng 0,7 lần hủy | Có thể cộng kỳ vọng dù hai khách đi chung đoàn. Muốn tính rủi ro cả hai cùng hủy cần xét phụ thuộc |
| Phương sai | Với biến 0/1 có xác suất p, phương sai là `p(1−p)` | Ước lượng từ 2 booking rất bất định. Giữ cả số mẫu bên cạnh tỷ lệ |
| Trung vị và đuôi | Với `[1, 1, 2, 2, 94]` ngày, trung bình 20 và trung vị 2 | Đọc cả phân vị và ngoại lệ trước khi đặt ngưỡng |
| Chuẩn hóa | Với trung bình train 10 và độ lệch chuẩn 4, giá trị 14 thành `(14−10)/4 = 1` | Lưu bộ tham số train, xử lý cột hằng riêng, tránh tính lại trên dữ liệu tương lai |

## 1C · Từ SQL sang mảng

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Booking và sự kiện có phiên bản"] --> B["SQL chọn dữ liệu biết tại T"]
  B --> C["Bảng có khóa và cột định kiểu"]
  C --> D["Tách theo thời gian"]
  D --> E["Học phép biến đổi trên train"]
  E --> F["Áp cùng phép biến đổi cho từng tập"]
  F --> G["Ma trận X và khóa đối chiếu"]
```

- **SQL** phù hợp để lọc phạm vi, tổng hợp lịch sử và kiểm grain gần dữ liệu. Tách các lần thanh toán khỏi số dòng booking trước khi ghép.
- **pandas** giúp kiểm một mẫu nhỏ, đọc thống kê từng cột và kiểm quan hệ ghép. Chú ý hai khóa rỗng có thể ghép với nhau khi merge, khác phép so sánh bằng thông thường trong SQL. Tách khóa thiếu trước khi ghép. [Tài liệu pandas.merge](https://pandas.pydata.org/docs/reference/api/pandas.merge.html).
- **NumPy** biểu diễn mảng số theo shape và dtype. Ma trận 1 triệu × 100 số float32 cần khoảng 400 MB riêng vùng giá trị, chưa gồm bản sao, khóa, bộ nhớ trung gian và model. [Cơ sở về mảng](https://numpy.org/doc/stable/user/absolute_beginners.html).

| Đầu vào | Xử lý đề xuất | Dấu hiệu sai |
| --- | --- | --- |
| Mã khách sạn `001` | Giữ chuỗi, chỉ mã hóa khi có lý do | Ép thành số 1 làm mất định danh hoặc tạo thứ tự giả |
| Kênh đặt | One-hot cho ít nhóm, giữ quy tắc cho nhóm mới | Tạo cột khác nhau giữa train và API |
| Lịch sử hủy | Phân biệt 0 lần, khách mới và thiếu nguồn | Mất phân vùng nhưng model hiểu là khách chưa bao giờ hủy |
| Ngày hủy thật, trạng thái cuối | Dùng dựng nhãn sau thời hạn quan sát | Đưa vào X làm lộ kết quả |

Đối soát số mẫu trước và sau JOIN, tập khóa rỗng hoặc trùng, kiểu và biên của từng cột. Khi chuyển bảng sang mảng, giữ cùng thứ tự khóa cho X và y. Nếu xáo trộn riêng một bên, số dòng vẫn khớp mà toàn bộ quan hệ mẫu và nhãn có thể sai.

[Tiếp theo · chọn bài toán và thước đo](02_ml_and_evaluation.md) · [Mục lục AI/ML](../README.md)
