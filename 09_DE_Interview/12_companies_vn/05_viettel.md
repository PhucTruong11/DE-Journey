# Viettel · giám sát thiết bị và xử lý dữ liệu theo thời gian sự kiện

**[Luyện 3 vòng · Kiến trúc, system design, SQL và Python](rounds/05_viettel.md)**

[Tài liệu sản phẩm Data Platform của Viettel AI](https://viettelai.vn/giai-phap/data-platform) giới thiệu tích hợp đa nguồn, kho dữ liệu, xử lý luồng sự kiện từ cảm biến IoT và báo cáo. Đây là nguồn về sản phẩm.

**Đề mô phỏng.** Giả sử cần giám sát các thiết bị tại trạm viễn thông. Mỗi thiết bị đang hoạt động gửi một heartbeat mỗi phút. Mục tiêu là cảnh báo sớm cho người trực và chốt độ phủ dữ liệu hằng ngày. Các ngưỡng và cách triển khai sau đây là giả định của bài.

## Q105 · Cơ bản

**Ba phút không thấy heartbeat. Có nên đánh dấu trạm đã ngừng hoạt động?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Chỉ biết chưa nhận được tín hiệu trong khoảng chờ. Kiểm tình trạng mạng truyền, gateway, hàng đợi, consumer và lịch bảo trì. Muốn kết luận trạm dừng cần tín hiệu độc lập như bộ giám sát nguồn hoặc phép đo từ bên ngoài.

<details>
<summary>Hỏi tiếp — Nếu 500 trạm cùng im lặng trong một phút?</summary>

Nhóm theo gateway, vùng và đường truyền. Tìm điểm chung và kiểm thời gian nhận cuối ở từng chặng trước khi phát hàng trăm cảnh báo độc lập.

</details>

</details>

## Q106 · Cơ bản

**Thiết bị đếm sequence từ 1 sau mỗi lần khởi động. Dùng cặp device_id và sequence để dedup có vấn đề gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Sau khi khởi động lại, bản mới có thể trùng với bản đã lưu. Dùng định danh thiết bị, phiên khởi động và số thứ tự nếu nguồn cung cấp. Giữ cả thời gian thiết bị đo và lúc gateway nhận.

<details>
<summary>Hỏi tiếp — Thiếu boot_id thì có coi sequence giảm là khởi động lại?</summary>

Gói đến trễ cũng làm sequence giảm. Tìm dấu hiệu reset từ nhật ký khởi động, uptime và giờ nhận. Gắn cờ trường hợp chưa chắc chắn để tránh xóa nhầm.

</details>

</details>

## Q107 · Ứng dụng · SQL

**Viết SQL tìm từng phút thiếu của A và B trong khoảng phút 0 đến trước phút 4. A gửi 0, 1, 1, 3. B không gửi gì.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Danh sách thiết bị hoạt động lấy độc lập từ inventory. Kỳ vọng thiếu A ở phút 2 và B ở cả bốn phút.

```sql
WITH devices(id) AS (VALUES ('A'),('B')),
minutes(m) AS (VALUES (0),(1),(2),(3)),
beats(id,m) AS (VALUES ('A',0),('A',1),('A',1),('A',3))
SELECT d.id, t.m
FROM devices d CROSS JOIN minutes t
WHERE NOT EXISTS (
  SELECT 1 FROM beats b WHERE b.id = d.id AND b.m = t.m
)
ORDER BY d.id, t.m
```

<details>
<summary>Hỏi tiếp — Nếu B chỉ được kích hoạt từ phút 2?</summary>

Giới hạn phút kỳ vọng theo khoảng hiệu lực từng thiết bị. Khi đó chỉ thiếu B ở phút 2 và 3. Với quy mô lớn, giới hạn theo ngày và vùng, hoặc tìm khoảng trống kèm hai biên từ inventory.

</details>

</details>

## Q108 · Ứng dụng

**120.000 thiết bị, mỗi thiết bị gửi 600 byte/phút. Băng thông trung bình có đủ để chọn cấu hình không?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Trung bình 2.000 sự kiện/s, tương ứng 1,2 MB/s và 103,68 GB/ngày tính theo hệ thập phân trước nén, bản sao và overhead. Nếu tất cả gửi trong 5 giây đầu mỗi phút thì riêng khoảng ấy trung bình 24.000/s.

<details>
<summary>Hỏi tiếp — Đích chỉ nhận 6.000/s và tải được dồn đều trong 5 giây đó?</summary>

Sau 5 giây tồn 90.000 sự kiện. Nếu không có thêm sự kiện trong 55 giây còn lại, cần 15 giây để xử lý hết. Phải so độ trễ này với hạn cảnh báo.

</details>

</details>

## Q109 · Ứng dụng

**Một vùng thường xuyên mất mạng rồi phát lại log sau 6 giờ. Đặt watermark trễ 6 giờ cho mọi cảnh báo có hợp lý không?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tách mục tiêu cảnh báo theo thời gian nhận và báo cáo theo thời gian đo. Dùng bộ hẹn giờ theo đồng hồ xử lý để phát hiện im lặng. Báo cáo có thể phát tạm, nhận log trễ rồi đính chính. Theo dõi độ trễ riêng từng vùng.

<details>
<summary>Hỏi tiếp — Không có event mới thì ai kích hoạt cảnh báo?</summary>

Dùng lịch độc lập đối chiếu inventory với lần nhận cuối hoặc timer theo thời gian xử lý. Chỉ dựa vào watermark sự kiện có thể khiến cảnh báo đứng yên khi nguồn im lặng.

</details>

</details>

## Q110 · Chuyên sâu

**Một vùng chiếm 65% lưu lượng. Chọn khóa Kafka thế nào nếu phải giữ thứ tự theo thiết bị và tính tổng theo vùng?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Phân phối bản tin theo device_id ổn định, kiểm thứ tự nguồn theo phiên thiết bị. Tính tổng cục bộ theo vùng, cửa sổ và nhóm thiết bị rồi gộp theo vùng. Giám sát độ trễ từng partition và chi phí ghép lần hai.

<details>
<summary>Hỏi tiếp — Có thể lấy trung bình các tỷ lệ mất tín hiệu cục bộ?</summary>

Cộng số phút thiếu và số phút kỳ vọng riêng rồi chia. Ví dụ 1/2 và 0/98 cho tỷ lệ toàn vùng 1%, trung bình hai tỷ lệ là 25%.

</details>

</details>

## Q111 · Chuyên sâu

**Thiết bị chuyển từ vùng Bắc sang Trung lúc 10:00. Lúc 16:00 mới nhận log đo lúc 09:50. Báo cáo và cảnh báo dùng vùng nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Theo lịch sử hiệu lực, 09:50 thuộc Bắc. Để gửi cảnh báo đang cần xử lý, định tuyến theo đội trực hiện tại nếu đó là quy tắc đã duyệt. Lưu cả vùng tại thời điểm đo và người nhận lúc xử lý.

<details>
<summary>Hỏi tiếp — Nếu nguồn sáng hôm sau sửa giờ chuyển thành 09:30?</summary>

Tìm các sự kiện trong khoảng từ 09:30 tới trước 10:00. Điều chỉnh tử và mẫu ở cả hai vùng, giữ phiên báo cáo đã gửi để có thể giải thích thay đổi.

</details>

</details>

## Q112 · Chuyên sâu

**Consumer khởi động lại và phát lại 30 phút log. Làm sao tránh mở hàng nghìn phiếu xử lý trùng?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Lưu trạng thái sự cố theo thiết bị, loại lỗi và lần bắt đầu. Chỉ sinh yêu cầu khi chuyển trạng thái. Ghi yêu cầu gửi cùng thay đổi trạng thái trong giao dịch, rồi chuyển cho dịch vụ nhận hỗ trợ khóa chống trùng. Đưa replay lịch sử qua đường tính lại báo cáo tách khỏi gửi cảnh báo.

<details>
<summary>Hỏi tiếp — Dịch vụ đã tạo phiếu nhưng phản hồi bị mất và không nhận khóa chống trùng?</summary>

Tra theo tham chiếu nghiệp vụ hoặc danh sách phiếu đã tạo. Nếu kết quả chưa xác định, đánh dấu cần đối soát, tránh tự động gửi lại vô hạn. Checkpoint của consumer không xác nhận hiệu ứng bên ngoài.

</details>

</details>

## Tự đánh giá

Bạn cần phát hiện được cả thiết bị chưa từng gửi log, nêu giới hạn của tín hiệu và tính đúng tải dồn theo giây. Ôn [Kafka và Flink](../06_streaming.md) · [hai trục thời gian](../../02_Data_Storage/03_Data_Warehouse/manual/04_bitemporal_corrections.md).

[Mục lục theo công ty](README.md) · [Bộ câu hỏi nền tảng](../README.md)
