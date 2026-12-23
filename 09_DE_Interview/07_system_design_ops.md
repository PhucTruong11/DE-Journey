# 07 · System design, độ tin cậy và chi phí

Với câu thiết kế, nêu rõ giả định có thể thay đổi quyết định của bạn. Mỗi ước tính phải có đơn vị và thời gian đo.

## Q49 · Cơ bản

**Khi nào chọn ETL, ELT hoặc kết hợp cả hai?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Xác định trường được phép lưu, chi phí xử lý lại và năng lực đích. Loại hoặc biến đổi thông tin hạn chế trước vùng không được phép nhận. Giữ phần đầu vào được phép và biến đổi theo nghiệp vụ sau nạp khi cần tái tính.

<details>
<summary>Hỏi tiếp — Nếu cần điều tra parser sai sau 3 tháng?</summary>

Chọn retention cho đầu vào đã được phép lưu, giữ schema và parser version. Nêu rõ trường đã loại không thể dựng lại và chi phí xin nguồn phát lại.

</details>

</details>

## Q50 · Cơ bản

[C2 · Quyết định giao số khi thiếu nguồn](20_decision_cases.md#c2--airflow-xanh-dbt-xanh-0700-phải-giao-báo-cáo) · [W2 · Tìm khoảng nạp bị thiếu](19_watermark_cases.md#w2--bốn-khoảng-song-song-khoảng-thứ-hai-bị-lỗi)

**Thiết kế dashboard có SLA 07:30. Bạn hỏi gì trước?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Giờ và múi giờ nguồn hoàn tất, phạm vi ngày, kỳ nào có thể sửa, mức đầy đủ, số người đọc và ai nhận cảnh báo. Xác định thành công ở thời điểm consumer đọc được đúng bản.

<details>
<summary>Hỏi tiếp — Nếu nguồn 07:25 mới xong mà xử lý tối thiểu 12 phút?</summary>

Ngay cả không chờ, sớm nhất là 07:37. Đề nghị phát sớm một phần được gắn nhãn, thay đổi hợp đồng giờ nguồn hoặc lùi cam kết. Không hứa giải quyết bằng tăng máy khi chưa đo.

</details>

</details>

## Q51 · Ứng dụng

**Nguồn phát 4.000 event/s, pipeline dừng 20 phút. Khi phục hồi xử lý 6.000 event/s. Bao lâu bắt kịp?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Tồn 4,8 triệu event. Nguồn vẫn phát nên tốc độ giảm tồn là 2.000/s. Cần 2.400 giây tức 40 phút sau khi phục hồi, giả định không có bottleneck khác.

<details>
<summary>Hỏi tiếp — Mục tiêu bắt kịp trong 10 phút?</summary>

Cần ít nhất 4.000 + 4.800.000/600 = 12.000 event/s hiệu dụng. Đo cả đích và quota nguồn, chừa biên cho retry.

</details>

</details>

## Q52 · Ứng dụng

**Bạn có 30 kỳ phải giao. Một kỳ trễ và một kỳ không khởi chạy. Tỷ lệ đúng hạn bao nhiêu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

28/30 = 93,33%. Dùng lịch kỳ vọng độc lập để sinh mẫu số. Chỉ nhìn bảng run sẽ loại mất kỳ chưa khởi chạy.

<details>
<summary>Hỏi tiếp — Khi nào cần gọi người trực ngay?</summary>

Khi người dùng có nguy cơ ra quyết định bằng số sai, không có bản an toàn hoặc thời gian còn lại dưới thời gian phục hồi. Dồn cảnh báo trùng theo sự cố và nêu hành động cần làm.

</details>

</details>

## Q53 · Ứng dụng

**Đội A không được xem dữ liệu tenant B. Thiết kế lớp kiểm soát nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Tách danh tính runtime, reader và quản trị. Thực thi quyền ở kho hoặc lớp dịch vụ tin cậy, dùng policy theo tenant khi phù hợp. Kiểm view, cache và đường export. Log chỉ chứa metadata cần thiết.

<details>
<summary>Hỏi tiếp — Bạn chứng minh bằng thử nghiệm nào?</summary>

Tạo dữ liệu giả hai tenant, dùng quyền reader thật của môi trường test. Thử đọc đúng tenant, sai tenant, truy vấn trực tiếp và đổi phiên qua cache. Kiểm cả vai trò có khả năng bỏ qua policy.

</details>

</details>

## Q54 · Chuyên sâu

**Một thay đổi schema phá dashboard. Làm sao chuyển đổi khi có nhiều consumer?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Thêm cấu trúc mới song song, định nghĩa mapping, backfill có kiểm định, chạy đối chiếu và chuyển từng consumer. Duy trì tương thích trong thời gian quan sát trước khi dừng phiên cũ.

<details>
<summary>Hỏi tiếp — Nếu dashboard cũ không xuất hiện trên lineage?</summary>

Rà lịch truy vấn, lịch export, owner và các consumer theo tháng. Khoảng quan sát ngắn không chứng minh đã hết người dùng. Chốt hạn và phương án quay lại với chủ dữ liệu.

</details>

</details>

## Q55 · Chuyên sâu

**Một hệ thống có backup hằng đêm. Có thể cam kết RPO 15 phút và RTO 1 giờ không?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Cần bằng chứng phục hồi tới mốc gần sự cố từ log hoặc nguồn phát lại và diễn tập tổng thời gian khôi phục. Backup mỗi đêm một mình có thể mất gần một ngày dữ liệu.

<details>
<summary>Hỏi tiếp — Đã restore xong sau 40 phút, kiểm kho mất 25 phút nữa thì sao?</summary>

Nếu người dùng chỉ được đọc sau kiểm, tổng 65 phút vượt RTO 5 phút. Xem bước nào làm song song an toàn và kiểm lại bằng diễn tập.

</details>

</details>

## Q56 · Chuyên sâu

**Hệ thống có 40 bảng, đổi kho mà không ngừng báo cáo như thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Dùng mốc snapshot nhất quán và phần thay đổi sau mốc. Dựng đích mới, đối chiếu tập khóa, tổng, thời gian, quyền và truy vấn BI theo từng nhóm. Giữ một nơi quyết định phiên đọc. Chuyển nhóm nhỏ trước.

<details>
<summary>Hỏi tiếp — Đã chuyển đọc rồi, phát hiện sai ở đích mới. Quay lại thế nào nếu nguồn cũ đã ngừng cập nhật?</summary>

Kiểm độ trễ và khả năng tái tạo phần thay đổi. Nếu nguồn cũ đã lỗi thời, phải đồng bộ bù hoặc phục vụ bản đã xác nhận kèm giới hạn. Chuyển con trỏ đơn thuần có thể gây mất dữ liệu đã thấy.

</details>

</details>

## Tự đánh giá

Bạn cần có sơ đồ, con số, một điểm hỏng, ngưỡng chuyển phương án và cách kiểm quyền. Đọc [dung lượng và di chuyển dữ liệu](../05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md), [Google SRE](https://sre.google/sre-book/monitoring-distributed-systems/) và [PostgreSQL Row Security](https://www.postgresql.org/docs/16/ddl-rowsecurity.html).

[Mục lục](README.md) · [Tiếp theo · Bảo vệ LapLapTech và Stock_Prediction](08_projects.md)
