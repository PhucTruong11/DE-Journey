# 11 · Ba buổi phỏng vấn mô phỏng

Để luyện riêng vòng hỏi sâu, chọn [4 case watermark](19_watermark_cases.md), [5 case bảo vệ quyết định](20_decision_cases.md) hoặc [12 bài SQL trực tiếp](21_sql/README.md).

Một người đóng vai ứng viên và một người đưa dữ kiện theo từng mốc. Nếu tự luyện, chỉ đọc tới mốc hiện tại, nói thành tiếng và ghi quyết định ban đầu trước khi xem dữ kiện tiếp. Mọi mốc thời gian, chi phí và sự cố ở đây đều là giả lập.

## Buổi 1 · Junior · 35 phút · Tỷ lệ so sánh laptop

**Phút 0–5.** Product hỏi “Sau khi đổi nút, tỷ lệ so sánh đã tăng chưa?”. Hãy hỏi ba câu trước khi chọn bảng.

**Phút 5–15.** Bạn chỉ có event xem chi tiết và mở trang so sánh, mã phiên, mã thiết bị, giờ nhận và danh sách laptop. Một phiên có thể xem nhiều máy. Hãy vẽ từ dữ liệu thô tới chỉ số theo ngày. Chọn khóa và giải thích một phép JOIN nguy hiểm.

**Phút 15–27.** Làm [SQL 3](10_live_coding.md#sql-3--tách-phiên-khi-trùng-timestamp) trên bảng sự kiện giả định khi thiếu mã phiên. Nêu điểm khác nếu công ty dùng phiên-ngày có sẵn.

**Phút 27–35.** Hai ngày có 8/10 và 18/90 phiên đủ điều kiện chạm cả hai trang. Trưởng nhóm nhận được báo cáo 50%. Giải thích trong 60 giây, sau đó đề xuất cách đo hiệu quả nút ở lần triển khai tới.

<details>
<summary>Đối chiếu với cách trả lời cho Product</summary>

“Trong 100 phiên-ngày đã mở chi tiết có 26 phiên-ngày cũng mở so sánh. Con số 50% là trung bình hai tỷ lệ ngày, cho ngày ít người và ngày đông người cùng trọng số. Nếu quyết định theo lượt sử dụng, em chọn 26%. Hiện mình chưa ghi nhận người dùng đã thấy hoặc bấm nút, cũng thiếu kỳ đối chứng. Em chưa kết luận thay đổi giao diện có hiệu quả.”

Trên bảng, vẽ event → cờ theo phiên-ngày → tổng cờ và mẫu số theo ngày → tỷ lệ kỳ. Tách danh sách laptop sang nhánh phân tích riêng. Ghi rõ múi giờ, định nghĩa phiên qua nửa đêm và quy tắc loại event lặp. Với thử nghiệm, chốt đơn vị phân nhóm, điều kiện đủ, sự kiện hiển thị, click, thời gian quan sát và chỉ số bảo vệ trước khi xem kết quả.

**Truy vấn sâu hơn** — Nếu chỉ có giờ nhận, hai event cùng giây có thể sắp theo ID cho kết quả ổn định, nhưng thứ tự thao tác thật vẫn chưa được chứng minh. Trừ điểm nếu tự gọi đây là tỷ lệ mua.

Ôn [Q01–08](01_business_grain.md#q01--cơ-bản) và [Q57, Q59](08_projects.md#q57--cơ-bản).

</details>

## Buổi 2 · Middle · 50 phút · DAG xanh, báo cáo lệch

**Phút 0–8.** 07:10, người dùng cần báo cáo 07:30 giờ Việt Nam. DAG thành công, trang tổng có 1.000 đơn, trang chi tiết chỉ có 970. Bạn làm gì trong 5 phút đầu? Ai cần biết?

**Phút 8–20.** Cả hai trang dùng cùng kỳ. Tổng đọc phiên 42, chi tiết dùng cache phiên 41. Nguồn lại vừa gửi một tệp sửa 6 đơn từ hôm kia. Tách hai vấn đề và nêu phép thử bác bỏ từng giả thuyết.

**Phút 20–32.** Làm [SQL 2](10_live_coding.md#sql-2--khôi-phục-trạng-thái-tại-giờ-chốt). Nếu một đơn đổi ngày, khoanh vùng các bảng cần sửa. Giải thích vì sao source freshness đạt chưa đủ.

**Phút 32–42.** Worker mất phản hồi ngay sau bước đổi phiên. Viết ra những bằng chứng cần đọc trước khi retry. Nếu không có đường xác minh, bạn xử lý thế nào?

**Phút 42–50.** Viết thông báo ngắn cho người dùng, nêu điều kiện mở lại báo cáo và một thay đổi phòng ngừa.

<details>
<summary>Đối chiếu trình tự ứng cứu và thông báo</summary>

1. Chặn dùng kết quả trộn phiên, giữ ảnh đã xác minh, lưu ID lượt chạy, phiên, bộ lọc, thời điểm và vai trò đọc. Xác định ai chịu trách nhiệm cho hạn 07:30.
2. Ép cả hai truy vấn thử về phiên 42 trong môi trường được phép, bỏ qua cache, so khóa hai chiều cùng quyền và quy tắc đếm. Nếu vẫn lệch, rà JOIN và filter. Chênh 30 chưa chứng minh chính xác 30 khóa bị thiếu.
3. Xử lý tệp sửa theo cutoff riêng. So giá trị cũ và mới của 6 đơn, xác định ngày cũ, mới và cửa sổ liên quan. Đối soát trước khi chuyển phiên. Tuổi bản ghi mới nhất không đo đủ tập khóa.
4. Đọc con trỏ phiên, biên nhận giao dịch, manifest và truy vấn từ phía reader. Nếu đã commit đúng thì hoàn tất ghi nhận. Nếu chưa rõ, dừng phát hành và giữ bản đã kiểm.

**Ví dụ lúc 07:15** — “Hai màn hình đơn hàng đang đọc khác phiên. Tạm dùng bản đã xác nhận lúc 06:30 cho phạm vi ghi trên báo cáo. Sáu điều chỉnh lịch sử đang được kiểm riêng. Đội dữ liệu sẽ cập nhật lại lúc 07:25.” Chỉ nêu bản 06:30 nếu thực sự có. Phòng ngừa bằng cache theo phiên, ghim phiên cho một lượt xem và kiểm từ quyền BI sau phát hành.

Ôn [Q25–32](04_airflow_dbt.md#q25--cơ-bản), [Q48](06_streaming.md#q48--chuyên-sâu) và [ca trực](../05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md).

</details>

## Buổi 3 · Senior · 65 phút · Đổi kho và bảo toàn lịch sử

**Phút 0–10.** Một nhóm muốn “đưa mọi thứ lên lakehouse”. Dữ liệu thị trường có nến và chỉ số giao thức đến muộn. BI cần số mới nhất, ML cần biết chính xác dữ liệu đã có khi chấm điểm. Hỏi về mục tiêu, quyền, tải và khả năng trực trước khi vẽ.

**Phút 10–23.** Thiết kế hai đường đọc chung nguồn. Nêu grain nến, grain quan sát metric, ranh giới snapshot, độ phủ, trạng thái chưa biết và cách xử lý sửa hồi tố. Đánh dấu đâu là đề xuất mở rộng so với [Stock_Prediction](../08_Stock_Prediction/README.md).

**Phút 23–35.** Giả sử luồng mới có 4.000 event/s. Sau 20 phút ngừng, sink chỉ đạt 9.000/s. Muốn bắt kịp trong 10 phút, kể cả 2 phút kiểm cuối. Tính thiếu bao nhiêu năng lực. Chọn một phương án khi chưa thể nâng sink.

**Phút 35–50.** Chuyển 40 bảng qua kho mới. Sau khi chuyển 10% người đọc, tổng toàn công ty bằng nhau nhưng nhóm A tăng 8%, B giảm 8%. Có tiếp tục không? Làm thế nào quay lại nếu đã có ghi riêng ở đích mới?

**Phút 50–65.** Bảo vệ quyết định chi phí. Một đề xuất tốn 6.000 đơn vị chuyển đổi, tiết kiệm ròng 500 mỗi tháng nhưng sản phẩm có thể dừng sau 9 tháng. Nói điều gì khiến bạn thay đổi đề xuất.

<details>
<summary>Đối chiếu thiết kế và các con số</summary>

- Giữ phiên nhận và thời điểm có thể sử dụng. Nến phân biệt sàn, cặp, khung và giờ mở. Metric phân biệt đối tượng, chỉ số, kỳ, đơn vị và phiên quan sát. Chọn phiên đã có tại cutoff khi tái tạo tập train. Phân biệt thiếu nguồn, chưa cấu hình, thiếu một phần và giá trị 0.
- Tồn 4,8 triệu. 9.000/s cho tốc độ giảm tồn 5.000/s, cần 16 phút trước khi kiểm. Mục tiêu 8 phút xử lý đòi 14.000/s, thiếu 5.000/s. Hai phút kiểm giả định vẫn theo kịp đầu vào. Nếu không thể tăng năng lực, thương lượng hạn hoặc một phạm vi ưu tiên có nhãn và không bỏ phần dữ liệu còn lại.
- Dừng mở rộng vì chưa giải thích được phân bổ. So cùng cutoff, đơn vị, mapping, bộ lọc, quyền và khóa đổi nhóm. Hai tỷ lệ đối dấu không tự triệt tiêu nếu quy mô gốc khác nhau. Ghi riêng ở đích mới đòi đồng bộ bù và xác minh trước khi quay lại.
- Chín tháng tiết kiệm 4.500, thiếu 1.500 so với chi phí chuyển. Hòa vốn sau 12 tháng nếu giả định giữ nguyên. Có thể chọn thay đổi nhỏ trước, trừ khi yêu cầu bắt buộc về tái hiện, quyền hoặc độ trễ khiến phương án cũ không còn đáp ứng.

Ôn [Q49–56](07_system_design_ops.md#q49--cơ-bản), [Q60, Q62](08_projects.md#q60--ứng-dụng), [Q67–68](09_ml_behavior.md#q67--ứng-dụng) và [bài tính dung lượng](../05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md).

</details>

## Phiếu chấm chung · 20 điểm

| Năng lực | 0 điểm | 2 điểm | 4 điểm |
| --- | --- | --- | --- |
| Đặt vấn đề | Đoán mục tiêu | Có KPI | Có người quyết định, phạm vi, hạn và điều kiện đổi quyết định |
| Độ đúng | Sai đơn vị đếm | Có khóa | Có phản ví dụ, biên thời gian, thiếu và trùng |
| Thực thi | Chỉ kể tên stack | Mô tả được luồng | Truy được một dòng hoặc tính đúng tải với đơn vị |
| Kiểm chứng | Tin trạng thái chạy | Có phép kiểm | Chỉ ra kết quả nào bác bỏ giả thuyết và cách phục hồi |
| Truyền đạt | Khẳng định quá bằng chứng | Có giới hạn | Chốt tác động, lựa chọn, đánh đổi và bước xác minh |

Dùng 1 hoặc 3 khi nằm giữa hai mức. Mốc tự luyện gợi ý là 16/20 và không mục nào dưới 2. Nếu câu trả lời làm lộ dữ liệu, dùng dữ liệu tương lai để đánh giá hoặc bỏ qua sai số đã biết, sửa tình huống đó trước khi tính tổng. Đây là thang tự luyện, từng công ty có tiêu chí riêng.

Sau buổi, ghi lại câu mình đã nói, giả định còn thiếu, một phản ví dụ, rồi nói lại trong 45 giây. Lần sau đổi đúng một tham số để kiểm tra khả năng suy luận.

[Quay lại mục lục phỏng vấn](README.md)
