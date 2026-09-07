# SDLC & Phương Pháp Phát Triển Phần Mềm

> SDLC (Software Development Life Cycle) là một quy trình chuẩn mực, giúp các nhóm kỹ sư biến một ý tưởng thành một phần mềm thực tế, đảm bảo chất lượng, chi phí và thời gian.

## 1. 6 Giai Đoạn Của SDLC

Dù dùng bất kỳ phương pháp nào, một phần mềm cũng đi qua các bước cơ bản:
1. **Requirement Analysis (Phân tích yêu cầu):** Khách hàng cần gì? Hệ thống cần tải được bao nhiêu người?
2. **Design (Thiết kế):** Kiến trúc Database thế nào? Dùng Cloud gì? (Đây là lúc Product Operation Engineer thể hiện).
3. **Implementation/Coding (Lập trình):** Viết code thực tế. (AI Agent đang làm cực tốt bước này).
4. **Testing (Kiểm thử):** Đảm bảo code chạy đúng, không có bug, bảo mật tốt.
5. **Deployment (Triển khai):** Đưa code lên server Production (dùng CI/CD).
6. **Maintenance (Bảo trì):** Sửa lỗi phát sinh, thêm tính năng mới, giám sát (Monitoring).

## 2. Mô Hình Agile & Scrum (Tiêu chuẩn hiện tại)

Trước đây, người ta dùng mô hình **Waterfall (Thác nước)** — làm xong từ A đến Z mới giao cho khách hàng (thường mất 6 tháng - 1 năm). Rủi ro là khi giao, khách hàng nói "Đây không phải cái tôi cần".

Ngày nay, **Agile** là tiêu chuẩn:
- Chia dự án thành các vòng lặp nhỏ gọi là **Sprint** (thường dài 2-4 tuần).
- Cuối mỗi Sprint, phải có một phần mềm nhỏ (nhưng chạy được) để demo cho khách hàng.
- Nhanh chóng nhận phản hồi và sửa đổi.

## 3. Tại Sao Data Engineer & POE Cần Biết SDLC?
Bởi vì vòng đời của dữ liệu (Data Lifecycle) chạy song song với vòng đời phần mềm. Bạn không thể xây Data Warehouse nếu không biết team Backend đang đổi cấu trúc Database ở Sprint nào. Đồng thời, biết quy trình sẽ giúp bạn quản lý các "AI Worker" tốt hơn theo từng chu kỳ ngắn.
