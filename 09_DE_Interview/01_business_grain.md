# 01 · Business, insight và grain

Mở đầu bằng quyết định và người chịu trách nhiệm. Mỗi câu giả định bạn có thể hỏi lại nhà tuyển dụng trước khi chọn chỉ số.

## Q01 · Cơ bản

**CEO muốn dashboard “sức khỏe sản phẩm”. Ba câu đầu tiên bạn hỏi gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Ai sẽ quyết định gì sau khi xem? Đối tượng nào đủ điều kiện và so với kỳ nào? Cần số vào lúc nào, sai hoặc trễ thì mất gì? Ví dụ nếu Product phải chọn trang cần sửa trong tuần, bắt đầu bằng tỷ lệ hoàn thành theo trang, lượt đủ điều kiện và lỗi hiển thị.

<details>
<summary>Hỏi tiếp — Nếu CEO chỉ muốn một con số?</summary>

Chọn một chỉ số gắn với quyết định, kèm mẫu số và điều kiện tạm ngừng diễn giải. Một tỷ lệ 100% từ một phiên chưa đủ để ưu tiên triển khai.

</details>

</details>

## Q02 · Cơ bản

**“Một dòng là một khách hàng” có phải định nghĩa grain đủ dùng?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Cần chốt thực thể, phạm vi và thời điểm. Hồ sơ hiện tại có thể dùng customer_id. Lịch sử hạng thành viên cần thêm phiên bản hoặc valid_from. Báo cáo hoạt động theo tháng cần customer_id và tháng theo múi giờ đã chốt.

<details>
<summary>Hỏi tiếp — Hai tài khoản được hợp nhất thì giữ số người cũ thế nào?</summary>

Lưu ánh xạ ID có hiệu lực và phiên bản quy tắc nhận diện. Phân biệt báo cáo đã phát hành với báo cáo tính lại theo ID hiện tại.

</details>

</details>

## Q03 · Ứng dụng

**Đơn A có hai sản phẩm, một mã giảm giá 30. Phân bổ doanh thu theo ngành hàng ra sao?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chốt giá trị trước giảm, hàng đủ điều kiện và đơn vị tiền. Với hai dòng 100 và 200, phân bổ theo tỷ trọng thành 10 và 20 nếu chính sách cho phép. Kiểm tổng phần giảm bằng 30 và tổng ròng bằng 270.

<details>
<summary>Hỏi tiếp — Nếu ba dòng bằng nhau và chỉ có 1 đồng giảm?</summary>

Đặt quy tắc phân bổ phần dư cố định, chẳng hạn ưu tiên dòng có phần lẻ lớn nhất rồi dùng ID để phá hòa. Hoàn hàng dựa trên số đã phân bổ ban đầu.

</details>

</details>

## Q04 · Ứng dụng

[C1 · Có nên rollback khi tỷ lệ chung giảm?](20_decision_cases.md#c1--product-muốn-rollback-vì-conversion-giảm) · [S02 · Kiểm mẫu số bằng SQL](21_sql/01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút)

**Cả mobile lẫn desktop đều tăng conversion, vì sao tổng giảm?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Xét thay đổi cơ cấu. Kỳ một mobile 1/10, desktop 72/90, tổng 73%. Kỳ hai mobile 18/90, desktop 9/10, tổng 27%. Cả hai nhóm tăng 10 điểm phần trăm nhưng trọng số chuyển sang mobile.

<details>
<summary>Hỏi tiếp — Làm sao tách ảnh hưởng của thay đổi cơ cấu?</summary>

Cố định trọng số kỳ một, tính kỳ hai bằng 0,1 × 20% + 0,9 × 90% = 83%. So với 73% và 27%, nêu rõ đã chọn kỳ một làm chuẩn.

</details>

</details>

## Q05 · Ứng dụng

**Dashboard ghi nhận tìm kiếm tăng 60%. Có nên tăng đầu tư cho search?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Tách số phiên tìm, lượt mỗi phiên, tỷ lệ có kết quả và hành động sau tìm. Tìm lặp có thể do thất bại hoặc do khám phá nhiều hơn. Kiểm lỗi tracking, bot và kênh truy cập trước khi đề xuất thử nghiệm.

<details>
<summary>Hỏi tiếp — Chỉ có sự kiện gõ từ khóa thì đo zero-result rate được không?</summary>

Chưa đủ bằng chứng. Cần search_id, phản hồi, số kết quả và lỗi. Tách request chưa trả lời khỏi response hợp lệ có 0 kết quả.

</details>

</details>

## Q06 · Chuyên sâu

**Hai phòng ban báo doanh thu tháng lệch 8%. Trình tự điều tra?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chốt cùng cửa sổ và phiên dữ liệu, rồi so định nghĩa giao dịch, trạng thái, thuế, tiền tệ và hoàn tiền. Dựng bảng chênh theo khóa dòng, chia thành chỉ bên A, chỉ bên B và cùng khóa khác số. Tổng các nhóm phải giải thích hết chênh lệch.

<details>
<summary>Hỏi tiếp — Nếu hai tổng bằng nhau nhưng khách vẫn khiếu nại?</summary>

Kiểm từng đơn và đơn vị tiền. Một dòng thừa 100 có thể bù đúng một dòng thiếu 100. So cả tập khóa, số lần xuất hiện và giá trị.

</details>

</details>

## Q07 · Chuyên sâu

**Bạn thiết kế A/B test cho nút so sánh. Vì sao chỉ so người đã click là sai?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Click xảy ra sau phân nhóm và có thể bị chính thiết kế tác động. Chốt đối tượng đủ điều kiện trước can thiệp, phân nhóm ổn định và đánh giá theo nhóm được gán. Theo dõi exposure, lỗi trang và tỷ lệ mở so sánh thành công.

<details>
<summary>Hỏi tiếp — Một người có 10 phiên thì đơn vị phân tích là gì?</summary>

Nếu random theo người, tổng hợp theo người hoặc xét phụ thuộc trong cùng người. Mười phiên không tạo ra mười người độc lập. Kiểm sự mất cân bằng phân nhóm trước khi đọc tác động.

</details>

</details>

## Q08 · Chuyên sâu

**Nguồn sửa số tháng trước sau khi đã gửi báo cáo. Bạn làm gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Giữ bản đã gửi cùng cutoff và phiên định nghĩa. Tạo bản điều chỉnh, liệt kê khóa thay đổi, chênh lệch theo kỳ và ai đã dùng số cũ. Thống nhất với chủ chỉ số khi nào phát hành lại và công bố lý do.

<details>
<summary>Hỏi tiếp — Nếu lãnh đạo chỉ muốn thấy một số duy nhất?</summary>

Cho mặc định xem bản đã duyệt mới nhất với ngày cập nhật. Giữ lịch sử để tái tạo quyết định cũ và có đường tra chênh lệch.

</details>

</details>

## Tự đánh giá

Bạn cần nói được ai sẽ hành động, grain, mẫu số và một giả thuyết khác cũng giải thích được số liệu. Ôn [chẩn đoán và thử nghiệm](../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) và [hai trục thời gian](../02_Data_Storage/03_Data_Warehouse/manual/04_bitemporal_corrections.md).

[Mục lục](README.md) · [Tiếp theo · SQL và mô hình dữ liệu](02_sql_modeling.md)
