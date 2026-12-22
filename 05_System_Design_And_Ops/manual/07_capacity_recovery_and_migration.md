# Từ giới hạn tải đến kế hoạch khôi phục và đổi kho

Một API đẩy đều 4.000 sự kiện mỗi giây, mỗi sự kiện 500 byte. Đội vận hành muốn đổi kho, đồng thời cam kết báo cáo bắt kịp trong 10 phút kể từ lúc dịch vụ hoạt động lại. Số liệu dưới đây là giả định thiết kế. Muốn biến thành cam kết cần diễn tập cả đường đọc cuối.

## 1. Kiểm ngân sách dung lượng

| Đại lượng | Phép tính | Ý nghĩa |
| --- | --- | --- |
| Đầu vào một ngày | 4.000 × 86.400 = 345,6 triệu sự kiện | Dùng để kiểm số khóa và ước lượng chi phí |
| Payload một ngày | 345,6 triệu × 500 = 172,8 GB | GB thập phân, chưa nén, chưa có envelope |
| Giữ 7 ngày, 3 bản sao | 172,8 × 7 × 3 = 3.628,8 GB | Chưa tính index, file tạm và dung lượng trống khi compact |
| Nguồn dừng gửi 20 phút | Phụ thuộc vào bộ đệm phía nguồn | Cần biết có dữ liệu để phát lại hay đã mất |
| Consumer dừng 20 phút, nguồn vẫn ghi | 4.000 × 1.200 = 4,8 triệu sự kiện | Tồn thêm 2,4 GB payload |

Khi một mã chiếm 60% lưu lượng và phải giữ thứ tự trong một partition, riêng partition ấy nhận 2.400/s. Nếu xử lý được 2.000/s, tồn vẫn tăng 400/s dù các máy khác rảnh. Đo từng partition và p95 kích thước sự kiện. Tách khóa chỉ khi nghiệp vụ cho phép ghép lại hoặc bỏ ràng buộc thứ tự cũ.

## 2. Tính thời gian thoát tồn

Gọi λ là tốc độ đến, μ là số sự kiện **được xác nhận ở đích** mỗi giây, B là số tồn. Với tải ổn định, thời gian bắt kịp xấp xỉ `B / (μ − λ)` khi μ > λ. Nếu μ ≤ λ và B > 0, không có thời điểm bắt kịp dưới giả định này.

- 6.000/s ở đích làm tồn giảm 2.000/s. Phải chờ thêm 40 phút. Tính từ lúc ngừng, hệ thống mất tròn một giờ trước cả bước kiểm cuối.
- Muốn xử lý hết trong 600 giây, đích phải nhận ít nhất 12.000/s, tương ứng 6 MB/s payload. Nếu 120 giây cuối dành riêng cho đối soát, cần 14.000/s trong 480 giây đầu và tiếp tục theo kịp dữ liệu mới.
- Reader 20.000/s, transform 16.000/s, sink 9.000/s thì trần lý tưởng là 9.000/s. Tồn giảm tối đa 5.000/s, cần ít nhất 960 giây. Tăng riêng reader còn có thể làm đầy hàng đợi.

**Cách kiểm.** Bơm tải giả lập ở môi trường riêng, dừng consumer, ghi thời điểm bản ghi cũ nhất chưa xử lý, rồi bật lại với tải mới vẫn tiếp diễn. Đo trên từng chặng từ nguồn đến dashboard, kể cả retry. So số event duy nhất đã lưu với tập đầu vào và tổng theo ngày. Offset về cuối chưa chứng minh dashboard đã đổi phiên.

## 3. Ngân sách phục hồi

RPO giới hạn khoảng dữ liệu có thể mất. RTO giới hạn thời gian khôi phục dịch vụ ở mức đã cam kết. Nếu có thể phục vụ tạm bản cũ, cần chốt riêng tuổi tối đa của bản này và hạn giao bản mới.

| Mốc của lần diễn tập | Phút từ khi lỗi | Điều có thể khẳng định |
| --- | ---: | --- |
| Mất kho lúc 09:00 | 0 | Backup 00:00 còn đọc được |
| Dựng lại snapshot | 25 | Chỉ có dữ liệu tới nửa đêm |
| Áp log tới 08:54 | 43 | Nếu log đầy đủ và đây là mốc cuối còn phục hồi được thì mất tối đa 6 phút trước sự cố |
| Đối soát, cấp quyền, mở BI | 63 | Nếu đây là mức dịch vụ đã cam kết, đạt RPO 15 phút nhưng trượt RTO 60 phút |

Kiểm tuổi bản log lâu nhất cần đọc khi replay, gồm khoảng từ snapshot đến lỗi, thời gian phát hiện, thời gian chờ và biên cho lần thử lại. Nếu log bị cắt theo dung lượng, retention theo giờ có thể không đủ ở ngày cao điểm. Không ghép số liệu của lần diễn tập này với giả định 20 phút ở phần trước.

## 4. Chuyển 40 bảng theo nhóm báo cáo

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  S["Nguồn có thứ tự thay đổi"] --> A["Snapshot nhất quán tại L"]
  S --> B["Giữ log từ ranh giới L"]
  A --> C["Kho mới cách ly"]
  B --> C
  S --> D["Kho cũ tiếp tục nhận dữ liệu"]
  C --> E{"So cùng mốc H"}
  D --> E
  E -->|Sai| F["Khoanh vùng và nạp bù"]
  F --> C
  E -->|Đạt| G["Chuyển nhóm đọc thử"]
  G --> I{"Đạt KPI và quyền truy cập?"}
  I -->|Có| J["Chuyển theo tập báo cáo"]
  I -->|Không| K["Kiểm phiên cũ trước khi quay lại"]
```

1. **Khoanh nhóm.** Một dashboard dùng 4 bảng phải đọc cùng phiên. Vẽ cả export cuối tháng, quyền theo tenant, cache và lịch làm mới. Chọn nhóm ít ảnh hưởng nhưng có dữ liệu đến muộn.
2. **Xác lập L.** Gắn snapshot với vị trí log bằng cơ chế nhất quán của nguồn. Nếu snapshot đã bao gồm giao dịch L, phát từ sau L. Nếu connector phát lại biên, loại trùng theo định danh thay đổi. Một timestamp lấy sau khi quét xong không bảo đảm không có khoảng trống.
3. **So tại H.** Đợi cả hai đích áp đủ qua H, cố định ảnh tại H và cùng phiên logic. Với nhiều nguồn độc lập, lưu tập vị trí theo nguồn. So khóa thiếu hai chiều, số bản mỗi khóa, giá trị, xóa, múi giờ, tổng theo nhóm và thời gian mở báo cáo. Hai đơn +100 và −100 có thể che nhau trên tổng.
4. **Chuyển đọc.** Chỉ một cơ chế chọn phiên. Khóa phiên cho cả lượt đọc, làm mới cache theo phiên. Ví dụ tiêu chí thử là không lệch khóa tài chính, không rò tenant, p95 dưới 2 giây ở 30 phiên đồng thời. Chốt ngưỡng cùng owner trước khi thử.
5. **Quay lại.** Nếu chỉ đổi reader và kho cũ vẫn nhận đủ, kiểm tới vị trí đã công bố rồi chuyển lại. Nếu đã nhận ghi riêng ở kho mới, tạm chặn ghi theo kế hoạch, thu phần chênh, xử lý xung đột theo chủ sở hữu và chứng minh kho cũ đã bắt kịp. Thiếu đường phát lại thì giữ bản đã kiểm và công bố giới hạn. Không chuyển mù về bản cũ.

**Chi phí quyết định.** Trong thời gian chạy đôi, cộng tiền giữ hai bản, truyền dữ liệu, truy vấn đối chiếu, người trực và cơ hội bị trì hoãn. Nếu tiết kiệm ròng 500 đơn vị/tháng sau chuyển đổi và chi phí một lần 6.000 thì cần 12 tháng hòa vốn ở tải cố định. Nếu chỉ một dashboard chậm, so phương án sửa plan trước khi đổi toàn kho.

[Theo dõi độ trễ và mức bão hòa](https://sre.google/sre-book/monitoring-distributed-systems/) · [Chọn stack](06_selecting_a_stack.md) · [Phỏng vấn Q49–Q56](../../09_DE_Interview/07_system_design_ops.md)
