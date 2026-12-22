# MoMo · từ một lần quét QR đến đối soát cuối ngày

**[Luyện 3 vòng · Kiến trúc, system design, SQL và Python](rounds/01_momo.md)**

[MoMo Data Ops – Senior Data Engineer](https://momo.careers/jobs/data-ops-senior-data-engineer-19998) đề cập độ tin cậy, giới hạn tài nguyên và chuyển từ BigQuery sang lakehouse kết hợp hạ tầng tại chỗ với cloud. [Tin Trainee Data Engineering](https://momo.careers/jobs/trainee-data-engineer-20524) còn đề cập trợ lý truy vấn bằng ngôn ngữ tự nhiên.

**Đề mô phỏng.** Ví giả lập nhận yêu cầu thanh toán, callback và tệp đối soát từ đối tác. Một đơn có thể thử thanh toán nhiều lần. Mỗi giao dịch thành công có thể hoàn từng phần. Quy ước ngày theo giờ Việt Nam. Các bảng, số liệu và ngưỡng sau đây do người soạn đặt ra.

## Q73 · Cơ bản

**100 đơn có 120 lần thử, 90 đơn trả tiền thành công. Product báo 90%, đội vận hành báo 75%. Ai đúng?**

<details>
<summary>Đối chiếu câu trả lời</summary>

90/100 đo khả năng hoàn tất theo đơn. 90/120 chỉ đo đúng tỷ lệ thành công của lần thử nếu có đúng 90 lần thử thành công. Cần đếm số lần thành công riêng và xác định cách xử lý lần còn chờ. Chốt cùng tập đơn và hạn quan sát.

<details>
<summary>Hỏi tiếp — Một đơn có hai lần trừ tiền thành công thì sao?</summary>

Đơn vẫn chỉ đóng góp một lần vào tỷ lệ hoàn tất. Hai bút toán phải được giữ để đối soát và cảnh báo khả năng thu hai lần.

</details>

</details>

## Q74 · Cơ bản

**Một callback được gửi lại ba lần. Bạn thiết kế khóa ở Raw và ở bảng giao dịch thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giữ ba lần nhận với receipt_id và giờ nhận riêng. Dùng cặp đối tác và event_id cho sự kiện duy nhất nếu nguồn cam kết khóa đó. Trạng thái thanh toán theo đối tác và payment_id có thể thay đổi qua nhiều sự kiện.

<details>
<summary>Hỏi tiếp — Cùng event_id nhưng khác amount?</summary>

Đặt hai bản cạnh nhau trong vùng cách ly, kiểm phiên nguồn và đối soát với đối tác. Chọn bản đến cuối sẽ che lỗi giao nhận.

</details>

</details>

## Q75 · Ứng dụng · SQL

**Viết SQL tính số tiền còn lại từng giao dịch. P1 thu 100, hoàn R1=20 hai lần do retry và R2=20. P2 thu 50 chưa hoàn. Đơn vị là nghìn đồng.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giả sử mỗi mã hoàn có nội dung bất biến, đã kiểm xung đột và chỉ đưa vào các khoản hoàn thành công. Đầu ra cần P1 = 60 và P2 = 50.

```sql
WITH paid(pid, amount) AS (VALUES ('P1',100),('P2',50)),
refunds(pid, rid, amount) AS (
  VALUES ('P1','R1',20),('P1','R1',20),('P1','R2',20)
), once_only AS (
  SELECT DISTINCT pid, rid, amount FROM refunds
), by_payment AS (
  SELECT pid, SUM(amount) AS returned FROM once_only GROUP BY pid
)
SELECT p.pid, p.amount - COALESCE(r.returned,0) AS net
FROM paid p LEFT JOIN by_payment r ON p.pid = r.pid
ORDER BY p.pid
```

<details>
<summary>Hỏi tiếp — Vì sao SUM(DISTINCT amount) sai?</summary>

R1 và R2 cùng giá trị nhưng có hai mã hợp lệ. Gộp theo giá trị chỉ trừ 20. Nếu tổng hoàn vượt tiền thu, báo sai lệch thay vì ép về 0.

</details>

</details>

## Q76 · Ứng dụng

**23:59 thanh toán thành công, 00:03 hôm sau mới nhận callback. Dashboard và tệp đối tác đang khác ngày. Bạn sửa bên nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Xác định từng bên đang báo ngày giao dịch, ngày ghi sổ hay ngày nhận. Lưu cả ba đồng hồ cùng múi giờ. Khi so đối tác phải dùng đúng kỳ quy ước của tệp, sau đó mới xác định dòng thiếu.

<details>
<summary>Hỏi tiếp — Báo cáo hôm qua đã gửi lúc 00:01?</summary>

Giữ phiên đã gửi và lập bản điều chỉnh có khóa tham chiếu, số chênh, thời điểm biết và người duyệt. Không lặng lẽ đổi lịch sử.

</details>

</details>

## Q77 · Ứng dụng

**Báo cáo ngày gần nhất quét 12 TB mỗi lượt trên BigQuery. Bạn kiểm gì trước khi chuyển engine?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đo byte đọc theo từng bảng, điều kiện lọc partition, cột cần dùng và số dòng sau JOIN. Thử cố định khoảng ngày trực tiếp trên cột phân vùng, thu hẹp cột và tiền tổng hợp đúng grain. So kết quả trên cùng ảnh dữ liệu.

<details>
<summary>Hỏi tiếp — Bảng phân vùng theo ngày nhận, người dùng lọc ngày thanh toán?</summary>

Phải tính cả phần về muộn. Nếu không có giới hạn trễ đáng tin, tạo mart theo ngày thanh toán nhận cập nhật theo khóa từ các lô mới. Đối soát định kỳ với lịch sử.

</details>

</details>

## Q78 · Chuyên sâu

**Hai luồng có cùng tổng 10 tỷ đồng sau khi chuyển kho. Đủ để chuyển dashboard chưa?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đối soát theo khóa giao dịch, phiên, loại tiền và đối tác tại cùng cutoff. Hai khoản lệch +100 và −100 vẫn có thể triệt tiêu. So cả danh sách giao dịch chờ, hủy và hoàn, rồi kiểm quyền và p95 từ phía người xem.

<details>
<summary>Hỏi tiếp — Làm thế nào giữ dữ liệu nhạy cảm trong vùng cho phép?</summary>

Chạy so sánh chi tiết trong vùng được duyệt. Chỉ xuất kết quả kiểm tổng hợp phù hợp quyền. Kiểm cả file trung gian, log và cache của đường đọc mới.

</details>

</details>

## Q79 · Chuyên sâu

**Từ 06:30 đến 07:00 còn 30 phút. Đối soát cần 18 phút, kiểm cuối 5 phút, backfill 12 phút. Cả hai tranh một cụm. Bạn xếp lịch thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Nếu chạy nối tiếp cần 35 phút. Ưu tiên đối soát và kiểm cuối khi backfill độc lập, dự kiến xong 06:53. Chia backfill thành đơn vị có thể tiếp tục sau, giới hạn tài nguyên và đo thời gian chờ thực.

<details>
<summary>Hỏi tiếp — Nếu đối soát phụ thuộc phần backfill?</summary>

Khoanh các partition bắt buộc. Với giả định trên chỉ còn 7 phút cho phần phụ thuộc. Nếu không đủ, báo nguy cơ trễ và giữ phiên đã kiểm.

</details>

</details>

## Q80 · Chuyên sâu

**Trợ lý AI trả lời “doanh số hôm qua” bằng tổng tiền thu trước hoàn. Làm sao ngăn câu trả lời hợp cú pháp nhưng sai nghĩa?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đặt tên riêng cho tiền thu, tiền hoàn và tiền ròng. Chọn metric đã duyệt cùng kỳ, quyền, độ mới và đơn vị. Khi có nhiều nghĩa, hỏi lại người dùng. So truy vấn sinh ra với bộ ví dụ có hoàn một phần và giao dịch qua ngày.

<details>
<summary>Hỏi tiếp — Hai nhóm hỏi cùng câu nhưng có quyền khác nhau?</summary>

Thực thi dưới danh tính phù hợp tại lớp dữ liệu. Phân tách cache theo phạm vi quyền và phiên. Dùng hai tài khoản thử với cùng câu hỏi để kiểm kết quả và cả dữ liệu trích dẫn.

</details>

</details>

## Tự đánh giá

Bạn có thể lần từ một đơn qua nhiều lần thử đến từng khoản hoàn, đồng thời giải thích được số thay đổi sau cutoff. Ôn [đếm đúng grain](../02_sql_modeling.md) và [vận hành](../07_system_design_ops.md).

[Mục lục theo công ty](README.md) · [Bộ câu hỏi nền tảng](../README.md)
