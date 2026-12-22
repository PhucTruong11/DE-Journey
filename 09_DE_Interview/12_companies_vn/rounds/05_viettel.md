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

## Vòng 2 · System design và sự cố · 25 phút

**Đổi giả định.** 12.000 thiết bị cùng gửi bù 6 giờ, mỗi phút một gói. Toàn hệ thống vẫn có 2.000 gói mới/s. Đích ghi được 8.000/s. Muốn xử lý bù trong 10 phút mà cảnh báo không chậm. Có đủ không?

<details>
<summary>Tính tải, tách hàng đợi và xử lý sự cố</summary>

Tồn 12.000 × 360 = 4.320.000 gói. Dành 2.000/s cho dữ liệu mới chỉ còn tối đa 6.000/s để bù, nên cần ít nhất 720 giây = 12 phút. Mục tiêu 10 phút yêu cầu 7.200/s để bù, tổng ít nhất **9.200/s** trước dự phòng. Đo thêm lưu lượng dồn trong từng giây.

Tách luồng mới và lịch sử ngay khi phân loại được ở gateway hoặc đầu vào. Dành quota ghi cho tín hiệu mới, giới hạn tốc độ bù. Nếu một partition FIFO đã bị chặn bởi log cũ, chỉ thêm hàng đợi sau consumer chưa giải quyết được điểm nghẽn. Theo dõi tuổi bản tin hiện hành, thời gian chờ timer và tỷ lệ phiếu lặp.

**Hỏi sâu.** Kiểm tra mỗi 60 giây có chắc mở phiếu đúng giây thứ 180? Không. Có thể trễ gần thêm 60 giây cộng độ trễ xử lý. Chốt sai số chấp nhận được và đo từ lúc hết hạn tới khi người trực nhìn thấy phiếu. Nếu cần chặt hơn, dùng timer theo hạn cụ thể và giám sát trễ.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Tìm khoảng thiếu liên tục

Đã biết các phút thiếu của A là 1, 2, 2, 3, 5, 6, 7, 8 và B là 2, 4. Đầu vào là phút nguyên tính từ một mốc UTC cố định, có thể trùng. Trả các khoảng thiếu từ ba phút liên tiếp trở lên theo từng thiết bị. Kết quả dạng nửa mở phải là A [1,4) và A [5,9).

<details>
<summary>Truy vấn DuckDB và giải thích cách nhóm</summary>

“Sau khi bỏ trùng, mỗi khi phút tăng đúng một đơn vị thì số thứ tự cũng tăng một. Hiệu của chúng giữ nguyên trong một dải liên tiếp.”

```sql
WITH missing(device, m) AS (
  VALUES ('A',1),('A',2),('A',2),('A',3),('A',5),
         ('A',6),('A',7),('A',8),('B',2),('B',4)
), distinct_minutes AS (
  SELECT DISTINCT device, m FROM missing
), runs AS (
  SELECT device, m,
         m - ROW_NUMBER() OVER (PARTITION BY device ORDER BY m) AS grp
  FROM distinct_minutes
)
SELECT device, MIN(m) AS start_minute, MAX(m) + 1 AS end_exclusive
FROM runs GROUP BY device, grp HAVING COUNT(*) >= 3
ORDER BY device, start_minute
```

Bước trước phải sinh phút kỳ vọng từ inventory như Q107. Nếu tính từ log nhận được, thiết bị im lặng cả ngày có thể biến mất. Khi chia lô theo ngày, nối dải cuối hôm trước với dải đầu hôm sau nếu liên tục và cùng kỳ hoạt động.

</details>
