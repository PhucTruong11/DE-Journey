# Kiến Trúc Ứng Dụng (Application Architecture)

> Kiến trúc hệ thống quyết định phần mềm của bạn có thể "sống sót" khi có 1 triệu người dùng cùng lúc hay không. 

## 1. Monolith (Kiến trúc nguyên khối)
- **Đặc điểm:** Toàn bộ code (UI, Logic, kết nối Database, xử lý thanh toán...) được gộp chung thành một cục duy nhất và chạy trên cùng một máy chủ.
- **Ưu điểm:** Dễ thiết kế, dễ code, dễ deploy cho các dự án nhỏ.
- **Nhược điểm:** Khi hệ thống phình to, một lỗi nhỏ ở chức năng "Gửi email" có thể làm sập toàn bộ ứng dụng (kể cả chức năng Mua hàng). Khó mở rộng (scale).

## 2. Microservices (Kiến trúc vi dịch vụ)
- **Đặc điểm:** Chia phần mềm khổng lồ thành nhiều dịch vụ nhỏ, hoàn toàn độc lập (Service Thanh toán riêng, Service Quản lý User riêng...). Chúng giao tiếp với nhau qua API.
- **Ưu điểm:** Một service chết, các service khác vẫn sống. Dễ dàng scale (nếu chức năng Thanh toán quá tải, chỉ cần mua thêm server cho đúng chức năng đó). Phù hợp với Cloud và container (Docker/Kubernetes).
- **Nhược điểm:** Cực kỳ phức tạp để quản lý, debug khó, cần hệ thống CI/CD mạnh mẽ.

## 3. Event-Driven Architecture (Kiến trúc hướng sự kiện)
- Đây là khái niệm cốt lõi cho Data Engineer (đặc biệt khi dùng Apache Kafka).
- **Đặc điểm:** Các hệ thống không gọi API trực tiếp với nhau (vì lỡ hệ thống kia chết thì request sẽ bị treo). Thay vào đó, chúng bắn ra các "Sự kiện" (Events) vào một ống dẫn trung tâm (Message Queue / Kafka). Ai cần dữ liệu thì tự ra ống dẫn đó mà lấy.
- **Lợi ích:** Giải quyết triệt để tình trạng thắt cổ chai (bottleneck), xử lý dữ liệu thời gian thực (Real-time streaming).

## Lời khuyên
Với vai trò POE, bạn không cần code lại toàn bộ Microservice từ đầu, nhưng bạn phải nhìn vào sơ đồ kiến trúc và biết: Data chảy từ Service A sang Service B bằng con đường nào? Có bảo mật không? Nếu Service B sập thì data có bị mất không?
