# VNG · VNGGames · log người chơi, Spark và doanh thu

**[Luyện 3 vòng · Kiến trúc, system design, SQL và Python](rounds/02_vnggames.md)**

[Tin Data Engineer của VNGGames](https://career.vng.com.vn/en/job-search/detail/6943-data-engineer-vnggames) nêu batch, streaming, xử lý lệch tải và thiếu bộ nhớ trên Spark, backfill và kiểm soát dữ liệu tài chính. [Tin Middle Data Engineer](https://career.vng.com.vn/tim-kiem-viec-lam/chi-tiet/6583-data-engineer-vnggames-vi?isShowForm=1) mô tả xử lý log trò chơi và dữ liệu người chơi.

**Đề mô phỏng.** Sau khi ra mắt mùa mới, đội sản phẩm muốn xem tỷ lệ người chơi quay lại và doanh thu vật phẩm. Bài dùng ngày lịch UTC và một game, trừ khi câu hỏi nêu khác.

## Q81 · Cơ bản

**Một người chơi đăng nhập hai máy, tạo ba nhân vật trên hai server. DAU là bao nhiêu?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Nếu DAU theo tài khoản, người này đóng góp 1 khi đủ điều kiện hoạt động. Theo nhân vật có thể là 3 nếu cả ba hoạt động. Đếm theo thiết bị trả lời một câu hỏi khác. Làm rõ login có được tính hay cần hành động chơi.

<details>
<summary>Hỏi tiếp — Cộng DAU từng server để lấy DAU toàn game được không?</summary>

Một tài khoản chơi cả hai sẽ bị đếm hai lần. Hợp tập tài khoản ở cấp game trước khi đếm. Nếu ID chỉ có nghĩa trong server thì cần mapping về tài khoản chung.

</details>

</details>

## Q82 · Cơ bản

**Có 1.000 tài khoản tạo hôm qua, 300 chơi hôm nay lúc 12:00. Có thể công bố retention D1 là 30% chưa?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Nếu cohort là tài khoản tạo hôm qua và đã chốt đủ, có thể báo 30% tạm tính tới trưa. Đợi hết ngày kế tiếp và qua hạn nhận log mới chốt. Nêu rõ nếu cohort được định nghĩa theo ngày chơi đầu tiên thì mẫu sẽ khác.

<details>
<summary>Hỏi tiếp — Người vào lúc 23:59 rồi quay lại lúc 00:01?</summary>

Có tính D1 theo ngày lịch. Nếu yêu cầu sau 24 đến trước 48 giờ kể từ lần đầu, hai phút không đủ.

</details>

</details>

## Q83 · Ứng dụng · SQL

**Viết SQL tính D1 cho hai cohort ngày 1 và 2. Log đã đóng đến hết ngày 2. A chơi ngày 1, hai lần ngày 2. B chơi ngày 1. C bắt đầu ngày 2.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giả sử lịch sử đầy đủ từ khi game ra mắt. Kỳ vọng ngày 1 có 2 người với D1 = 0,5. Ngày 2 có 1 người với D1 chưa biết.

```sql
WITH plays(uid,d) AS (
  VALUES ('A',1),('A',2),('A',2),('B',1),('C',2)
), active AS (
  SELECT DISTINCT uid, d FROM plays
), cohort AS (
  SELECT uid, MIN(d) AS d0 FROM active GROUP BY uid
)
SELECT c.d0, COUNT(*) AS players,
       CASE WHEN c.d0 + 1 <= 2 THEN COUNT(a.uid) * 1.0 / COUNT(*) END AS d1
FROM cohort c LEFT JOIN active a ON c.uid = a.uid AND a.d = c.d0 + 1
GROUP BY c.d0 ORDER BY c.d0
```

<details>
<summary>Hỏi tiếp — Chỉ còn log 30 ngày thì MIN(d) có nghĩa gì?</summary>

Đó là lần đầu thấy trong cửa sổ. Dùng bảng ngày chơi đầu tiên được duy trì từ trước hoặc gắn nhãn không đủ lịch sử. Tránh biến người cũ thành người mới.

</details>

</details>

## Q84 · Ứng dụng

**Một máy mất mạng rồi gửi 5.000 log cũ khi kết nối lại. Làm sao giữ bảng xếp hạng nhanh và báo cáo ngày đúng?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Lưu giờ sự kiện, giờ nhận, ID và thứ tự nếu có. Cập nhật nhanh bằng sự kiện được xác nhận hợp lệ, gắn trạng thái tạm. Đưa log đến sau ngưỡng sang luồng điều chỉnh, tính lại cửa sổ liên quan và so với nguồn máy chủ.

<details>
<summary>Hỏi tiếp — Đồng hồ thiết bị chạy nhanh hai ngày?</summary>

Tách bản có thời gian bất thường để kiểm với máy chủ. Tránh cho mốc tương lai kéo watermark vượt các sự kiện thật.

</details>

</details>

## Q85 · Ứng dụng

**Một task Spark đọc 70 GB trong khi trung vị chỉ 200 MB. Tăng số executor có giải quyết được không?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Xem dung lượng đầu vào, shuffle read, spill và phân bố khóa. Nếu cùng một khóa guest dồn vào một partition, thêm máy vẫn để một task làm phần nặng. Xét tách guest hoặc tổng hợp cục bộ trước shuffle.

<details>
<summary>Hỏi tiếp — Có thể thêm số ngẫu nhiên vào khóa rồi cộng distinct user của các nhóm?</summary>

Không nếu một user rơi vào nhiều nhóm. Muốn cộng chính xác phải phân nhóm loại trừ nhau theo user hoặc hợp lại các tập trước khi đếm.

</details>

</details>

## Q86 · Chuyên sâu

**Job chết vì hết bộ nhớ khi xuất danh sách người chơi trả phí. Bạn tìm nguyên nhân trong 5 phút đầu thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Xác định driver hay executor chết từ log và stage cuối. Driver có thể đang nhận toàn bộ kết quả. Executor có thể giữ bảng broadcast quá lớn, một nhóm quá rộng hoặc cache không còn cần thiết. Kiểm kích thước sau giải mã trước khi tăng RAM.

<details>
<summary>Hỏi tiếp — Bên nhận cần một file duy nhất?</summary>

Đo giới hạn kích thước và thời gian. Ghi phân mảnh có manifest rồi hợp tuần tự nếu bắt buộc. Tránh gom toàn bộ hàng vào bộ nhớ driver.

</details>

</details>

## Q87 · Chuyên sâu

**Một bản sửa vật phẩm làm sai doanh thu 14 ngày. Làm sao backfill khi stream bán hàng vẫn chạy?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Cố định phiên mapping và mốc nguồn H, dựng bảng tạm cho các ngày tác động. Đối soát theo đơn, game, loại tiền và khoản hoàn. Thu thay đổi sau H, áp lại theo khóa tới mốc bàn giao, rồi chuyển quyền ghi và phiên đọc có kiểm soát.

<details>
<summary>Hỏi tiếp — Stream vẫn ghi vào bảng cũ đúng lúc đổi?</summary>

Đặt ranh giới vị trí cho từng partition, ngăn writer cũ ghi sau bàn giao và xác minh không có khoảng trống. Nếu thiếu cơ chế đó, tạm dừng ghi đích có kiểm soát trong khi nguồn vẫn lưu log.

</details>

</details>

## Q88 · Chuyên sâu

**Cửa hàng xác nhận thu tiền nhưng server chưa cấp vật phẩm. Dashboard doanh thu vẫn khớp. Phát hiện lỗi ở đâu?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tách trạng thái thanh toán khỏi nghĩa vụ cấp vật phẩm. Đối chiếu từng dòng đơn với biên nhận cấp, xét số lượng, lần cấp lại và thời hạn xử lý. Theo dõi cả trường hợp đã cấp nhưng thanh toán bị hủy.

<details>
<summary>Hỏi tiếp — Có 200 đơn thiếu lúc 10:00, 20 đơn thiếu lúc 10:10. Đã sửa 180 đơn?</summary>

Chỉ suy ra hàng đợi giảm ròng 180. So giao tập hai danh sách và kiểm biên nhận để biết các đơn cũ đã cấp, bị hủy hay rơi khỏi phạm vi báo cáo.

</details>

</details>

## Tự đánh giá

Bạn cần giải thích vì sao DAU khác tổng theo server, nhận ra D1 chưa đủ tuổi và chỉ rõ bằng chứng phân biệt OOM ở driver với executor. Ôn [Spark và lưu trữ](../05_storage_compute.md) · [streaming](../06_streaming.md).

[Mục lục theo công ty](README.md) · [Bộ câu hỏi nền tảng](../README.md)
