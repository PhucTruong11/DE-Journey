# 20 · Luyện bảo vệ quyết định khi đề thay đổi

[Phỏng vấn DE](README.md) · [4 case watermark](19_watermark_cases.md) · [SQL thực hành](21_sql/README.md)

Đây là tình huống tự biên soạn. Tập theo cặp hoặc tự ghi âm. Trong lượt đầu, chỉ đọc đề. Lượt hai, mở câu hỏi phản biện, đổi đúng một giả định và nói rõ phần nào trong quyết định cũ còn đúng.

[C1 · KPI](#c1--product-muốn-rollback-vì-conversion-giảm) · [C2 · Airflow và dbt](#c2--airflow-xanh-dbt-xanh-0700-phải-giao-báo-cáo) · [C3 · Spark](#c3--spark-chậm-tăng-máy-liệu-có-kịp) · [C4 · Consumer](#c4--consumer-ghi-xong-rồi-chết-khách-nhận-thông-báo-hai-lần) · [C5 · ML](#c5--ml-đánh-giá-rất-cao-triển-khai-lại-tệ)

## Nhịp trả lời trong 90 giây

| Thời gian | Việc cần làm | Câu có thể dùng |
| --- | --- | --- |
| 0–15 giây | Hỏi điều có thể đổi đáp án | “Bên nhận cần số tạm hay dùng để quyết toán?” |
| 15–30 giây | Chốt grain, mốc thời gian và giới hạn | “Em giả định mỗi đơn có một ID trong từng cửa hàng và có thể được sửa.” |
| 30–55 giây | Lần theo một dòng qua hệ thống | “Đơn A đổi từ 100 thành 120. Nếu cộng cả hai thì doanh thu bị dư 100.” |
| 55–75 giây | Nêu lựa chọn, chi phí và phương án khác | “Em chọn đọc chồng vì API có giới hạn truy cập. Nếu cần đủ lịch sử xóa, em sẽ đề nghị nguồn cung cấp nhật ký thay đổi.” |
| 75–90 giây | Kiểm kết quả và ngưỡng đổi ý | “Em chạy lại cùng lô, so tập ID, tổng và phiên mà dashboard thực sự đọc.” |

Tránh kể hết công nghệ quen dùng. Nếu thiếu thông tin, hỏi một câu có tác động lớn nhất rồi công khai giả định để tiếp tục giải.

## C1 · Product muốn rollback vì conversion giảm

**Đề.** Sau đổi giao diện, web tăng từ 80/100 lên 9/10, app tăng từ 2/10 lên 30/100. Tỷ lệ chung lại giảm. Giám đốc muốn rollback ngay. Em trả lời gì? Giả sử mỗi người ở đúng một kênh và được đếm một lần mỗi kỳ.

<details>
<summary>Diễn giải cho người quyết định trước khi nói SQL</summary>

“Em xác nhận tỷ lệ chung giảm từ 82/110, khoảng 74,5%, xuống 39/110, khoảng 35,5%. Nhưng ở từng kênh, web tăng 80% lên 90%, app tăng 20% lên 30%. Lượng người đã chuyển mạnh sang kênh có tỷ lệ thấp hơn. Em sẽ tách thay đổi cơ cấu khỏi tác động giao diện trước khi khuyên rollback.”

1. Kiểm cách đếm khách, nguồn marketing, lỗi ghi nhận app, cửa sổ đủ thời gian chuyển đổi và khách dùng nhiều thiết bị. Nếu có giao dịch lặp, dựng cờ mỗi người như [S02](21_sql/01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút).
2. Cố định cơ cấu cũ 100 web và 10 app. Áp tỷ lệ mới được 90 + 3 = 93 trong 110, khoảng 84,5%. Tỷ lệ chuẩn hóa tăng 10 điểm phần trăm. Đây là phép tách cơ cấu mô tả, chưa chứng minh nguyên nhân.
3. Hiển thị cả số thực tế lẫn số chuẩn hóa. Thử nghiệm ngẫu nhiên hoặc đối chứng đáng tin cậy giúp đánh giá tác động giao diện, đổi lại mất thời gian và cần đủ mẫu. Nếu có lỗi thanh toán đã xác nhận, xử lý sự cố ngay.

**Hỏi xoáy.** Nếu chính giao diện đẩy khách web sang app thì sao? Chuẩn hóa theo kênh sau can thiệp có thể che một phần tác động. So kết quả theo nhóm được phân ban đầu, theo dõi đường chuyển kênh và báo giới hạn của hai bảng tổng hợp.

</details>

## C2 · Airflow xanh, dbt xanh, 07:00 phải giao báo cáo

**Đề.** 06:50, lịch yêu cầu 10 cửa hàng cho ngày D. Freshness đạt, test khóa đạt, nhưng Gold chỉ có 8 cửa hàng, tổng 800 triệu. Hôm qua đủ 10, tổng 1 tỷ. BI vẫn trỏ phiên hôm qua. Finance cần số chốt. Sales cần ưu tiên gọi cửa hàng. Em làm gì trong 10 phút?

<details>
<summary>Lời giải · Đưa một quyết định riêng cho từng người dùng</summary>

“Em chưa công bố số chốt. Trước hết em xác định 2 cửa hàng có biên nhận số 0 hay bị mất dữ liệu, rồi kiểm đúng phiên D từ Raw tới BI. Nếu thiếu thật, em báo Finance trạng thái thiếu, giữ phiên cũ có nhãn ngày rõ ràng và gửi Sales danh sách đã xác minh nếu được phép. Chưa đủ căn cứ nói doanh thu giảm 20%.”

- **06:50–06:53.** Lấy lịch cửa hàng hoạt động làm tập gốc. So biên nhận theo cửa hàng, ngày, lô. Một nguồn mới nhất đủ làm MAX thời gian mới dù hai nguồn khác chưa tới. Khóa duy nhất cũng chỉ kiểm các dòng đang tồn tại.
- **06:53–06:56.** Kiểm ID của lần gọi dbt, tập model được build, môi trường và kỳ đích. Nếu Raw đủ nhưng Gold mất hai khóa, kiểm JOIN, bộ lọc và phạm vi incremental. Nếu Gold đúng mà BI cũ, kiểm phiên được xuất bản, kết nối và cache.
- **06:56–07:00.** Chốt thông điệp và giờ cập nhật tiếp. Với dữ liệu thiếu, tạo bản tạm riêng có độ phủ 8/10 và danh sách thiếu nếu chính sách cho phép. Chỉ phát bản chính sau khi so danh sách khóa, tổng theo nguồn cùng cutoff và truy vấn qua tài khoản BI.

**Nếu hai nguồn gửi tệp rỗng có xác nhận?** Có thể đủ 10/10 theo bằng chứng giao nhận. Nếu báo cáo yêu cầu một hàng mỗi cửa hàng, nối danh mục và điền 0 cho đúng hai nguồn đã xác nhận. Không suy từ 8 dòng có doanh thu rằng chỉ 8 nguồn đã gửi.

**Đánh đổi.** Chờ đủ bảo vệ số chốt nhưng trễ SLA. Tách bản tạm giảm thời gian chờ nhưng phải quản lý hai phiên và ngăn dùng nhầm. Chạy lại toàn bộ dễ thao tác nhưng tốn thời gian và có thể lặp hiệu ứng ngoài kho. Ưu tiên sửa phạm vi đã định vị. [Tự viết truy vấn phát hiện lệch](21_sql/03_pipeline.md#s12--hai-hệ-thống-cùng-tổng-tiền-vẫn-lệch-dữ-liệu--15-phút).

</details>

## C3 · Spark chậm, tăng máy liệu có kịp?

**Đề.** Bảng sự kiện 600 GB nối danh mục 4 GB. Một khóa UNKNOWN chiếm 45% số sự kiện. 199 task xong trong 5 giây, một task mất 180 giây. Thời gian mục tiêu cho stage là 60 giây. Không được tăng RAM. Có nên broadcast ngay?

<details>
<summary>Lời giải · Nêu bằng chứng trước khi chọn kỹ thuật</summary>

“Em nghi dữ liệu lệch theo khóa. Em so shuffle read, số bản ghi, spill và thời gian GC của task cuối với trung vị, rồi kiểm khóa UNKNOWN có thực sự nằm trong partition đó không. Nếu đúng và nghiệp vụ cho phép gắn nhãn mặc định, em tách nhánh này trước khi JOIN.”

1. 45% là tỷ lệ **số dòng**. Chỉ ước khoảng 270 GB khi kích thước trung bình tương đương. Kiểm danh mục có đúng một bản hiệu lực cho mỗi khóa, nếu không có thể đang bị nhân dòng.
2. Nếu UNKNOWN luôn ánh xạ tới một bộ thuộc tính cố định, gán bộ đó rồi UNION ALL với phần đã JOIN. Hai nhánh phải rời nhau và phủ đủ, quyết định riêng cho NULL. Nếu UNKNOWN có nghĩa theo thời gian, không được gắn cứng.
3. Nếu chỉ cần ít cột danh mục, lọc và chiếu cột trước. Đo kích thước thực khi tạo bảng băm tại executor. 4 GB lưu trữ chưa đủ cơ sở hứa vừa RAM. Broadcast có thể giảm shuffle nhưng tốn bộ nhớ trên từng executor.
4. Nếu vẫn phải nối khóa nóng, có thể chia khóa đó thành nhiều nhóm bằng hàm băm trên ID sự kiện, nhân bản đúng dòng danh mục liên quan vào các nhóm. Đổi lại tăng dữ liệu và phức tạp. Chỉ tăng số partition theo cùng khóa không giải tán một khóa duy nhất.

**Kiểm sau thay đổi.** So số dòng theo khóa, tỷ lệ không khớp, tổng tiền và thời gian task chậm nhất trên cùng ảnh. Với LEFT JOIN nhiều một, số dòng đích phải bằng sự kiện đầu vào. Mục tiêu 60 giây phải đo lại.

**Đổi giả định.** Nếu task chậm không có thêm dòng hay byte, kiểm worker, I/O, GC, lịch cấp tài nguyên. Nếu phần lớn thời gian là đọc tệp trước JOIN, ưu tiên lọc partition và cột. Không áp dụng chia khóa khi chưa có bằng chứng.

</details>

## C4 · Consumer ghi xong rồi chết, khách nhận thông báo hai lần

**Đề.** Partition 2 đã lưu vị trí đọc tiếp 41. Event e7 tại offset 41 tăng tổng từ 100 lên 130 và tạo thông báo. DB đã commit nhưng worker chết trước khi lưu vị trí 42. Sau khởi động lại, xử lý thế nào? Nếu cùng e7 xuất hiện tại offset 57 thì sao?

<details>
<summary>Lời giải · Tách giao dịch lưu dữ liệu khỏi gửi ra ngoài</summary>

“Em dự kiến sẽ đọc lại 41. Nếu DB đã ghi nhận e7, em cần chứng minh nhánh cộng 30 và ghi yêu cầu thông báo cũng đã commit cùng nó. Em cho phép đọc lại, nhưng mỗi sự kiện hợp lệ chỉ làm thay đổi số dư một lần.”

1. Trong cùng giao dịch DB, ghi khóa duy nhất theo phạm vi nguồn, tenant và ID sự kiện. Chỉ khi thêm mới thành công mới cập nhật tổng và thêm bản ghi outbox với ID thông báo ổn định. Nếu cùng ID khác payload thì đưa vào luồng điều tra có lưu vết.
2. DB rollback trước commit thì thử lại. DB đã commit thì nhận diện e7 đã xử lý và giữ 130. Chỉ xác nhận vị trí đọc tiếp 42 khi mọi offset tới 41 trong partition đã xử lý bền vững. Không nhảy qua các offset trước còn lỗi.
3. Worker gửi outbox dùng cùng khóa chống lặp với bên nhận nếu được hỗ trợ. Nếu gửi thành công nhưng mất phản hồi, tra biên nhận trước khi gửi lại. Khi bên nhận không hỗ trợ tra cứu hay chống lặp, phải nêu rõ rủi ro trùng hoặc bỏ sót.

**Tại sao không dùng offset làm khóa duy nhất?** e7 ở 57 có vị trí khác nhưng vẫn là cùng nghiệp vụ. So theo ID, phiên và hợp đồng nguồn. Hai lần mua hợp lệ bằng tiền nhau lại phải được tính riêng. Lưu dấu đủ lâu cho phạm vi replay, cân đối chi phí lưu.

**Cách khác.** Nếu nguồn phát số dư tuyệt đối có phiên tăng, cập nhật theo phiên có thể đơn giản hơn cộng delta. Cần nguồn đủ tin cậy và vẫn phải kiểm việc gửi thông báo. Lưu offset trước DB giảm đọc lặp nhưng có thể mất tiền khi DB rollback.

</details>

## C5 · ML đánh giá rất cao, triển khai lại tệ

**Đề.** Lúc 06:30 dự báo lô nào trễ 07:00. Khi huấn luyện, truy vấn chọn bản đo mới nhất có giờ đo trước 06:30. A đo 06:25 trễ 8 phút, ghi nhận 06:26. Bản sửa cùng giờ đo còn 2 phút, chỉ xuất hiện 06:32. Một lô B không khởi chạy nên không có log. Chọn đặc trưng nào? Có nên chuyển sang mô hình lớn hơn?

<details>
<summary>Lời giải · Tái tạo một lần chấm trước khi đổi model</summary>

“Em lấy lịch lô phải có làm tập gốc. Mỗi dòng là một pipeline, một ngày nghiệp vụ và một thời điểm chấm. Tại 06:30 A chỉ có thể biết 8 phút. B phải được giữ lại với trạng thái thiếu tín hiệu. Lấy 2 phút hay loại B đều khiến đánh giá quá lạc quan.”

1. Lọc cả thời gian đo và thời gian khả dụng tới cutoff, sau đó mới xếp phiên. Lưu cùng định nghĩa feature, phiên dữ liệu và kết quả chấm. Tách những lô chưa đủ bằng chứng để chốt nhãn.
2. Chia thời gian train, validation, test theo thứ tự. Chỉ dùng nhãn đã biết khi huấn luyện. Chọn ngưỡng trên validation bằng chi phí bỏ sót và báo nhầm. So với quy tắc cũng được tối ưu trên validation.
3. Theo dõi tỷ lệ được chấm, số ca cần kiểm thủ công và tải người trực. So feature lịch sử với giá trị đã lưu tại lúc phục vụ, trên cùng tập khóa. Nếu lệch, sửa dữ liệu trước khi tăng độ phức tạp.

**Đánh đổi.** Lưu ảnh từng lần chấm dễ kiểm toán nhưng tốn chỗ. Lưu lịch sử thay đổi rồi dựng lại tiết kiệm bản sao nhưng phải giữ thời gian biết từng phiên. Nếu chỉ còn giá trị cuối, không thể chứng minh quá khứ chính xác. Ghi lại từ hôm nay và đánh giá song song trước khi chuyển.

**Hỏi tiếp.** Model giảm phạt từ 9 xuống 6 so với quy tắc cũ. Có nên dùng? Trong [thí nghiệm SQL và Python](../06_AI_ML_For_DE/cases/03_pipeline_delay.md), quy tắc được chỉnh ngưỡng cũng đạt 6. Chưa có bằng chứng trả thêm chi phí vận hành model là đáng giá.

</details>

## Bài mô phỏng 35 phút

- 5 phút đọc C2, hỏi lại yêu cầu và quyết định sơ bộ.
- 15 phút viết [S12](21_sql/03_pipeline.md#s12--hai-hệ-thống-cùng-tổng-tiền-vẫn-lệch-dữ-liệu--15-phút), nêu trường hợp cùng tổng nhưng lệch khóa.
- 10 phút chuyển sang [W2](19_watermark_cases.md#w2--bốn-khoảng-song-song-khoảng-thứ-hai-bị-lỗi). Giả sử khoảng bị thiếu vừa về sau lúc báo cáo đã gửi.
- 5 phút trình bày cho Finance một câu về tác động, một câu về giới hạn và một câu về lần cập nhật kế tiếp.

Dùng [phiếu chấm chung](11_mock_interviews.md#phiếu-chấm-chung--20-điểm). Nếu chưa có kinh nghiệm production, nói rõ đây là tình huống mô phỏng và chỉ ra cách sẽ kiểm tra giả định.
