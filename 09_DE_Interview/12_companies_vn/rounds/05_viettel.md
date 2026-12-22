# Viettel · Khi nào mở phiếu mất tín hiệu?

[Đề và nguồn tham khảo Q105–Q112](../05_viettel.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** Mỗi thiết bị gửi một tín hiệu mỗi phút. Sau ba phút không có tín hiệu hợp lệ, người trực cần một phiếu điều tra. Khi gateway kết nối lại, sáu giờ dữ liệu cũ tràn về. Hãy thiết kế hệ thống không tạo hàng loạt phiếu giả.

**Khi ứng viên hỏi lại**, có danh mục thiết bị với mốc kích hoạt và bảo trì. Gateway có tín hiệu theo dõi riêng. Báo cáo ngày đo độ phủ theo giờ đo UTC. Đường cảnh báo dùng giờ nhận của tín hiệu hiện hành đã qua kiểm tra độ trễ. Gói lịch sử được đánh dấu riêng.

<details>
<summary>Mở sơ đồ và giải thích ba đồng hồ</summary>

```mermaid
flowchart LR
  A["Thiết bị và gateway"] --> K["Kafka · theo thiết bị"]
  K --> V{"Tin hiện hành hợp lệ?"}
  V -->|Có| T["Trạng thái lần nhận cuối"]
  I["Inventory và lịch bảo trì"] --> W["Bộ kiểm tra theo giờ hệ thống"]
  T --> W
  G["Sức khỏe gateway"] --> W
  W --> O["Sự cố và yêu cầu gửi trong cùng giao dịch"]
  O --> P["Dịch vụ phiếu · khóa chống trùng"]
  K --> R["Raw · gồm cả phát lại"]
  R --> M["Độ phủ theo phút đo và thiết bị"]
  I --> M
```

“Em dùng giờ đo để trả lời phút nào có dữ liệu, giờ nhận để cập nhật trạng thái hiện tại, còn giờ hệ thống kích hoạt kiểm tra kể cả khi luồng hoàn toàn im lặng. Với thiết bị chưa từng gửi, em lấy mốc kích hoạt làm điểm bắt đầu chờ.”

Có thể dùng worker kiểm định kỳ và bảng trạng thái có index theo hạn kế tiếp nếu quy mô cho phép. Khi số timer và tốc độ sự kiện tăng, cân nhắc Flink với trạng thái theo khóa. Cơ chế tạo phiếu cần lưu trạng thái sự cố và yêu cầu gửi bền vững cùng nhau. Khi gateway mất kết nối, nhóm cảnh báo theo gateway và giữ danh sách thiết bị ảnh hưởng. Gói cũ chỉ sửa báo cáo lịch sử.

</details>
