# 09 · AI/ML, giao tiếp và trách nhiệm

Năm câu đầu dành cho DE làm cùng nhóm ML. Ba câu cuối luyện cách trình bày trách nhiệm cá nhân. Dùng trải nghiệm thật và nói rõ giới hạn nếu chỉ có dự án cá nhân.

## Q65 · Cơ bản

**Nhóm ML cần bảng dự đoán hủy thuê bao trong 30 ngày. Grain là gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Một hàng mỗi tài khoản đủ điều kiện tại mốc chấm T. Feature chỉ dùng dữ liệu biết được trước hoặc tại T theo quy ước. Nhãn là hủy trong khoảng tương lai đã định. Giữ cohort, phiên feature và ngày nhãn đủ trưởng thành.

<details>
<summary>Hỏi tiếp — Nếu mới quan sát 10 ngày mà chưa hủy?</summary>

Nhãn 30 ngày chưa đủ bằng chứng để ghi âm tính. Chờ hết cửa sổ cộng độ trễ nhận nhãn hoặc áp dụng phương pháp phù hợp dữ liệu kiểm duyệt.

</details>

</details>

## Q66 · Cơ bản

**Khi nào chọn SQL rule thay vì ML?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Quy tắc nghiệp vụ rõ, ít ngoại lệ và yêu cầu giải thích cao thì SQL có thể đủ. Đề xuất ML khi có dữ liệu nhãn đáng tin và mục tiêu cải thiện cụ thể so với baseline.

<details>
<summary>Hỏi tiếp — Nếu mô hình accuracy 99%?</summary>

Với 1% ca dương, đoán tất cả âm cũng đạt 99%. Xem precision, recall, chi phí sai và số ca đội vận hành xử lý được.

</details>

</details>

## Q67 · Ứng dụng

[C5 · Chọn đúng bản dữ liệu khi chấm lúc 06:30](20_decision_cases.md#c5--ml-đánh-giá-rất-cao-triển-khai-lại-tệ) và giải thích khi nào cần đổi model.

**Snapshot 10:00 được sửa lúc 12:00. Chấm điểm 11:00 dùng giá nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chọn phiên dữ liệu có hiệu lực và đã khả dụng lúc 11:00. Lọc theo available_at trước khi chọn version thắng. Bản đến lúc 12:00 có thể dùng cho lần chấm sau.

<details>
<summary>Hỏi tiếp — Nếu bảng chỉ lưu bản mới nhất?</summary>

Không tái tạo đáng tin cậy mốc cũ nếu không còn Raw hoặc lịch sử phiên. Ghi khoảng dữ liệu không đủ điều kiện và bổ sung lịch sử cho các lần sau.

</details>

</details>

## Q68 · Ứng dụng

**Train và serving cùng công thức nhưng khác giá trị. Điều tra ra sao?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Lấy cùng entity, thời điểm và phiên model. So timezone, độ trễ cập nhật, TTL, mapping, mặc định NULL và cách làm tròn. So từng feature trước khi xem output model.

<details>
<summary>Hỏi tiếp — Nếu online store đã ghi đè bản cũ?</summary>

Cần log vector hoặc tham chiếu phiên đã dùng với kiểm soát dữ liệu nhạy cảm. Có thể chạy đối chiếu song song trên mẫu mới để đo tỷ lệ sai khác.

</details>

</details>

## Q69 · Ứng dụng

**Trợ lý RAG trả lời đúng nội dung nhưng trích dẫn tài liệu sai quyền. Bạn sửa ở đâu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Giữ quyền đọc theo tài liệu và từng đoạn, kiểm tenant và quyền hiện hành khi truy hồi, kiểm quyền khi mở nguồn, tách cache theo phạm vi. Gỡ đoạn khỏi chỉ mục và cache khi thu hồi quyền.

<details>
<summary>Hỏi tiếp — Đánh giá chất lượng sau sửa bằng gì?</summary>

Tập câu hỏi có tài liệu chuẩn, câu không đủ bằng chứng và hai người dùng có quyền khác nhau. Đo truy hồi đúng, tính hỗ trợ của trích dẫn, khả năng từ chối và số lần lộ tài liệu trái quyền.

</details>

</details>

## Q70 · Chuyên sâu

**Kể một lần bạn phát hiện số sai sau khi đã gửi báo cáo.**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chọn ca có thật. Nêu ai bị ảnh hưởng, chỉ số và kỳ, cách bạn xác định phạm vi, người bạn thông báo, hành động giảm tác động và cách xác nhận số sửa. Phân biệt phần mình làm với phần đội khác làm.

<details>
<summary>Hỏi tiếp — Nếu chưa gặp sự cố production?</summary>

Dùng lỗi trong dự án hoặc thử nghiệm có chủ đích, gọi đúng tên. Mô tả cách tái hiện và phép thử bắt lỗi. Không biến số mô phỏng thành thiệt hại thật.

</details>

</details>

## Q71 · Chuyên sâu

**Bạn và analyst bất đồng về định nghĩa khách active. Bạn xử lý thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Đề nghị mỗi bên đưa quyết định cần hỗ trợ và 3 khách có kết quả phân loại khác nhau. So login, dùng tính năng và trả phí theo cùng kỳ. Nếu mục đích khác nhau, đặt tên riêng và ghi owner, phạm vi, phiên định nghĩa.

<details>
<summary>Hỏi tiếp — Nếu phải giao ngay trong ngày?</summary>

Dùng định nghĩa đã duyệt gần nhất nếu còn phù hợp, nêu hạn chế và công bố ngày chốt lại. Nếu quyết định rủi ro cao, đề xuất hoãn phần chưa có bằng chứng.

</details>

</details>

## Q72 · Chuyên sâu

**Nếu được làm lại dự án với nửa ngân sách, bạn bỏ gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Nêu mục tiêu không được phá như tính đúng, độ mới, lịch sử và quyền. Xếp chi phí theo stage, đề nghị giảm tần suất ngoài giờ cao điểm hoặc gộp tác vụ, kiểm lại thời gian phục hồi và tải người dùng.

<details>
<summary>Hỏi tiếp — Người phỏng vấn yêu cầu chứng minh tiết kiệm 50% thì sao?</summary>

Nếu chưa đo, gọi đó là mục tiêu. Đưa thiết kế đo cùng workload, chi phí compute, lưu trữ, truyền dữ liệu, giờ vận hành và ngưỡng quay lại. Trình bày phần chưa thể ước lượng.

</details>

</details>

## Tự đánh giá

Dùng ví dụ có bằng chứng, phân biệt tác động kỹ thuật và tác động kinh doanh. Đọc [feature và thời gian](../06_AI_ML_For_DE/manual/03_features_labels_and_time.md), [RAG](../06_AI_ML_For_DE/manual/06_rag_pipeline.md) và [Feast](https://docs.feast.dev/getting-started/concepts/point-in-time-joins).

[Mục lục](README.md) · [Tiếp theo · Viết SQL và Python trực tiếp](10_live_coding.md)
