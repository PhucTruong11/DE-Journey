# NAB Innovation Centre Vietnam · dữ liệu vận hành và báo cáo có thể kiểm chứng

**[Luyện 3 vòng · Kiến trúc, system design, SQL và Python](rounds/04_nab.md)**

Tin [Data Engineer Senior / Lead](https://www.linkedin.com/jobs/view/data-engineer-senior-lead-at-nab-innovation-centre-vietnam-4422357666) và [Senior Consultant, Data Engineer](https://vn.linkedin.com/jobs/view/senior-consultant-data-engineer-at-nab-innovation-centre-vietnam-4441938752) do NAB Innovation Centre Vietnam đăng trên LinkedIn đề cập chuẩn hóa chỉ số, tích hợp nhiều nguồn, lineage và phân tích hoạt động triển khai phần mềm.

**Đề mô phỏng song ngữ.** Nhóm quản lý trong ngân hàng muốn biết các đợt phát hành có ổn định hơn không. Hệ thống nhận log triển khai, danh sách dịch vụ và phiếu sự cố. Thử trả lời bằng tiếng Anh trong 90 giây rồi đối chiếu với lập luận bên dưới.

## Q97 · Cơ bản

**What counts as a production deployment? Một bản phát hành chạy qua ba vùng và retry hai lần. Bạn đếm mấy lần?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Nếu đo thay đổi đưa tới người dùng, chốt grain theo dịch vụ và ID đợt triển khai logic. Lưu các lần thử theo vùng trong bảng chi tiết. Xác định tiêu chí cho rollout một phần. Không dùng số dòng log để suy ra số thay đổi.

<details>
<summary>Hỏi tiếp — What if the same commit is deployed again after a rollback?</summary>

Cùng mã nguồn nhưng có thể là đợt triển khai khác. Dùng deployment_id ổn định qua retry, ghi liên kết với rollback và phân loại theo quy tắc đã duyệt.

</details>

</details>

## Q98 · Cơ bản

**A team shipped twice as often. Has reliability improved?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Cần so tỷ lệ thay đổi gây lỗi, số phút người dùng bị ảnh hưởng và mức độ nghiêm trọng trong cùng phạm vi dịch vụ. Nếu từ 2 lỗi trên 20 đợt sang 3 trên 40, tỷ lệ giảm từ 10% còn 7,5% nhưng số lỗi tăng.

<details>
<summary>Hỏi tiếp — Would you rank teams on this metric?</summary>

Cần kiểm độ phủ log, quy mô mẫu và tính chất dịch vụ trước. Trình bày xu hướng trong từng nhóm và độ bất định. Hạn chế dùng một tỷ lệ để xếp hạng cá nhân.

</details>

</details>

## Q99 · Ứng dụng · SQL

**Calculate the fraction of deployments linked to an incident. D1 có hai phiếu, D2 không có, D3 có một. D4 còn trong cửa sổ quan sát.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giả sử ID triển khai duy nhất toàn hệ thống, liên kết đã được xác nhận và nguồn phiếu đã đủ cho các đợt trưởng thành. Cần trả 2 đợt trên 3.

```sql
WITH deployments(did, mature) AS (
  VALUES ('D1',TRUE),('D2',TRUE),('D3',TRUE),('D4',FALSE)
), tickets(did,tid) AS (
  VALUES ('D1','T1'),('D1','T2'),('D3','T3')
), affected AS (
  SELECT DISTINCT did FROM tickets
)
SELECT COUNT(a.did) AS affected_count, COUNT(*) AS eligible_count,
       COUNT(a.did) * 1.0 / NULLIF(COUNT(*),0) AS rate
FROM deployments d LEFT JOIN affected a ON d.did = a.did
WHERE d.mature
```

<details>
<summary>Hỏi tiếp — What if incidents are linked by time alone?</summary>

Sự cố xảy ra sau triển khai chỉ tạo một nghi vấn. Giữ riêng liên kết được xác minh và liên kết suy đoán. Không kết luận triển khai gây lỗi chỉ từ thứ tự thời gian.

</details>

</details>

## Q100 · Ứng dụng

**How would you handle daylight saving time? Hai log đều ghi 02:15 giờ Sydney khi đồng hồ được lùi lại.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giữ timestamp UTC hoặc offset gốc và tên vùng Australia/Sydney. Nếu nguồn chỉ có giờ địa phương trùng, cần thêm bằng chứng như offset hoặc thứ tự sự kiện có mốc chuẩn. Cách ly trường hợp mơ hồ.

<details>
<summary>Hỏi tiếp — How long is a business day?</summary>

Lấy hai mốc nửa đêm địa phương liên tiếp rồi đổi từng mốc sang UTC. Ngày chuyển giờ có thể dài 23 hoặc 25 giờ. So thời lượng trên đồng hồ UTC.

</details>

</details>

## Q101 · Ứng dụng

**The incident feed stops but deployments keep arriving. Should the dashboard show zero failures?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Dùng heartbeat, mốc nhận gần nhất và số phân vùng đủ từ nguồn sự cố. Đánh dấu tỷ lệ chưa đủ dữ liệu và hiện phiên hoàn chỉnh gần nhất kèm thời điểm. Vẫn có thể công bố số triển khai độc lập nếu nguồn đó đạt.

<details>
<summary>Hỏi tiếp — How would you detect a silent partial outage?</summary>

Kiểm danh sách dịch vụ kỳ vọng theo từng vùng, đối chiếu với dữ liệu điều khiển độc lập. Một dịch vụ còn gửi log có thể che việc cả vùng khác đã ngừng.

</details>

</details>

## Q102 · Chuyên sâu

**An auditor asks why last quarter’s figure changed. How would you reproduce both reports?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giữ định danh lần phát hành, phiên dữ liệu đầu vào, mapping dịch vụ theo thời gian, phiên công thức và cutoff. Dựng lại bản cũ bằng đúng các phiên đã lưu. So từng deployment_id để tách phiếu mới đến, đổi chủ sở hữu và thay đổi logic.

<details>
<summary>Hỏi tiếp — Can you reproduce it with only a Git SHA?</summary>

Git SHA giúp xác định mã. Cần cả đầu vào, tham số và lịch sử mapping. Nếu lịch sử thiếu, nêu rõ phần nào chỉ có thể ước tính.

</details>

</details>

## Q103 · Chuyên sâu

**How do you let analysts investigate incidents without exposing customer information in logs?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Xuất bảng giới hạn trường gồm mã sự cố thay thế, dịch vụ, thời điểm và mức độ. Đặt quyền ở lớp truy vấn, kiểm cả dữ liệu xuất, bộ nhớ đệm và trường văn bản. Dữ liệu chi tiết cần đường truy cập riêng được phê duyệt.

<details>
<summary>Hỏi tiếp — What would you test before release?</summary>

Với dữ liệu giả ở hai nhóm, thử tài khoản được phép và bị giới hạn qua cả truy vấn trực tiếp và báo cáo lưu sẵn. Kiểm kết quả tổng hợp có tiết lộ trường hợp cá biệt hay không.

</details>

</details>

## Q104 · Chuyên sâu

**You have two minutes before a leadership meeting. The dashboard reports a 40% improvement but one region is missing. What do you say?**

<details>
<summary>Đối chiếu câu trả lời</summary>

“One region is missing from the incident feed, so I can’t confirm the 40% improvement. I recommend using the last complete report for today’s decision. I’ll compare the same regions across both periods and give you an update by 11:00 Sydney time.”

Mốc cập nhật là cam kết liên lạc. Tách nó khỏi giờ dự kiến sửa xong.

<details>
<summary>Hỏi tiếp — Can we publish the remaining regions?</summary>

“Yes, if we clearly label the coverage and compare the same set of regions. We should avoid presenting that result as a bank-wide trend.”

</details>

</details>

## Tự đánh giá

Tự nói lại câu trả lời bằng tiếng Anh, nêu rõ mẫu số, mốc chốt và điều chưa thể kết luận. Ôn [business và grain](../01_business_grain.md) · [giao tiếp khi có sự cố](../09_ml_behavior.md).

[Mục lục theo công ty](README.md) · [Bộ câu hỏi nền tảng](../README.md)
