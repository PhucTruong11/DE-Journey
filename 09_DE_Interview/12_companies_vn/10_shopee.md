# Shopee · flash sale, voucher, skew và chỉ số thương mại tải cực cao

Dựa trên bối cảnh kỹ thuật công khai của sàn thương mại điện tử quy mô khu vực (tham khảo các vị trí Data Engineer tại [Shopee Careers](https://careers.shopee.vn/)), bài toán điển hình xoay quanh **SQL nâng cao, tối ưu Spark/Hadoop/ClickHouse/BigQuery, Airflow, CDC và xử lý lưu lượng đột biến trong các kỳ sale lớn (11.11, 12.12)**.

**Đề mô phỏng (Nhóm D · regional/global e-commerce giant).** Toàn bộ bảng, số liệu và kịch bản là giả định luyện tập, không đại diện cho hạ tầng nội bộ của Shopee.

## Q145 · Cơ bản

**Trong báo cáo flash sale, GMV khác với tiền người mua thực trả (buyer paid) và doanh thu ròng của sàn ở điểm nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

GMV thường đo tổng giá trị hàng hóa trước giảm giá/hoàn hủy (tùy định nghĩa từng công ty phải chốt rõ). Tiền người mua thực trả trừ voucher/xu/khuyến mãi được áp. Doanh thu của sàn chỉ là phí hoa hồng/quảng cáo/vận chuyển sàn thực thu — không được đánh đồng GMV với doanh thu sàn.

<details>
<summary>Hỏi tiếp — Đơn đã bấm đặt nhưng chưa thanh toán hết giờ flash sale?</summary>

Cần tách rõ `placed_gmv` (đơn tạo) với `paid_gmv` và `completed_gmv` (sau hủy/hoàn) để không thổi phồng kết quả chiến dịch.

</details>

</details>

## Q146 · Cơ bản

**Khi một hot seller chiếm 40% lượng đơn trong khung 00:00–00:10, điều gì xảy ra với job Spark `GROUP BY seller_id` hoặc `JOIN` theo `seller_id`?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Toàn bộ dữ liệu của hot seller dồn về **một partition/task duy nhất (data skew)**: 99% task xong trong 1 phút nhưng 1 task treo 30 phút hoặc OOM vì shuffle spill.

<details>
<summary>Hỏi tiếp — Nêu 2 cách xử lý skew an toàn mà vẫn giữ đúng tổng tiền?</summary>

Bật AQE skew join nếu là phép nối; hoặc **salting** (gắn hậu tố ngẫu nhiên `0..k-1` cho khóa nóng, tính tổng phụ theo `(seller_id, salt)`, rồi cộng lại theo `seller_id` ở bước sau). Với phép `JOIN`, phía bảng nhỏ tương ứng phải nhân bản cùng dải salt hoặc dùng broadcast nếu đủ nhỏ.

</details>

</details>

## Q147 · Ứng dụng · SQL

**Viết SQL tính `gmv`, `discount` và `buyer_paid` cho từng đơn hàng khi một đơn có nhiều dòng sản phẩm (`order_items`) và nhiều mã giảm giá (`vouchers`). Tránh bẫy fan-out nhân đôi tiền.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB: `O1 → (200, 50, 150)`, `O2 → (150, 25, 125)`.

```sql
WITH order_items(order_id, line_id, buyer_id, item_amt) AS (
  VALUES ('O1', 'L1', 'B1', 100), ('O1', 'L2', 'B1', 100), ('O2', 'L3', 'B2', 150)
),
vouchers(order_id, voucher_id, discount_amt) AS (
  VALUES ('O1', 'V1', 30), ('O1', 'V2', 20), ('O2', 'V1', 25)
),
order_gmv AS (
  SELECT order_id, buyer_id, SUM(item_amt) AS gmv
  FROM order_items GROUP BY order_id, buyer_id
),
order_disc AS (
  SELECT order_id, SUM(discount_amt) AS total_disc
  FROM vouchers GROUP BY order_id
)
SELECT
  g.order_id,
  g.gmv,
  COALESCE(d.total_disc, 0) AS discount,
  g.gmv - COALESCE(d.total_disc, 0) AS buyer_paid
FROM order_gmv g
LEFT JOIN order_disc d ON g.order_id = d.order_id
ORDER BY g.order_id;
```

<details>
<summary>Hỏi tiếp — Nếu nối thẳng `order_items` với `vouchers` theo `order_id` thì `O1` ra bao nhiêu?</summary>

2 items × 2 vouchers = 4 dòng → `SUM(item_amt) = 400` (nhân đôi GMV) và `SUM(discount_amt) = 100` (nhân đôi giảm giá).

</details>

</details>

## Q148 · Ứng dụng

**Kênh real-time báo flash sale có 1 triệu đơn trong 5 phút đầu, nhưng báo cáo chốt ngày sáng hôm sau chỉ có 940 nghìn. Bạn kiểm 3 giả thuyết nào trước?**

<details>
<summary>Đối chiếu câu trả lời</summary>

1. **Khác định nghĩa đơn:** Real-time đếm cả event `order_created` bị hủy/spam/chưa thanh toán, trong khi batch lọc `paid`.
2. **Trùng event ở streaming:** Retry hoặc at-least-once chưa khử trùng theo `order_id` trên dashboard nhanh.
3. **Đổi múi giờ/cutoff hoặc rớt partition cuối ngày:** Kiểm tra biên `00:00` UTC vs UTC+7 và kiểm coverage từng shard nguồn ở cả hai luồng.

<details>
<summary>Hỏi tiếp — Có nên bắt dashboard real-time khớp 100% đến từng đơn với báo cáo tài chính?</summary>

Không bắt buộc nếu chi phí quá cao; phải gắn nhãn rõ `estimated / provisional` cho luồng nhanh và giữ một đường batch chuẩn đã đối soát cho tài chính và hoa hồng seller.

</details>

</details>

## Q149 · Ứng dụng

**Bạn cần đồng bộ 50 bảng MySQL (orders, payments, items...) sang kho phân tích bằng CDC (Change Data Capture). Bẫy phổ biến nhất khi vừa nạp snapshot ban đầu vừa bắt binlog là gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

**Mất hoặc trùng thay đổi ở ranh giới giữa snapshot và binlog.** Phải ghi nhận chính xác vị trí log (`GTID`/binlog file + offset) *trước* khi bắt đầu đọc snapshot nhất quán, rồi phát lại binlog từ vị trí đó theo kiểu idempotent (`MERGE` theo khóa + version/LSN/op).

<details>
<summary>Hỏi tiếp — Khi nguồn thực hiện `DELETE` cứng trên MySQL?</summary>

Snapshot định kỳ dạng append hoặc `WHERE updated_at > ...` sẽ bỏ sót xóa cứng. CDC phải phát bản ghi tombstone (`op = 'd'`) để kho phân tích đánh dấu `is_deleted` hoặc xóa mềm giữ lịch sử kiểm toán.

</details>

</details>

## Q150 · Chuyên sâu

**Với bài toán xếp hạng Top 100 sản phẩm bán chạy theo từng ngành hàng mỗi phút trên 10 triệu event/phút, bạn phân biệt kiến trúc streaming + OLAP và batch ra sao?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tách thành 2 bước: streaming (Kafka + Flink/Spark Structured Streaming) cộng dồn số lượng bán theo cửa sổ trượt/nhảy `(category_id, sku_id, window)` kèm watermark cho dữ liệu trễ, ghi vào kho đọc nhanh (ClickHouse/Redis/key-value serving). Bước lấy Top 100 đọc trên bảng đã tổng hợp thay vì quét lại 10 triệu event thô mỗi lần user mở trang.

<details>
<summary>Hỏi tiếp — Phải giới hạn RAM state của streaming bằng cách nào?</summary>

Dùng watermark hợp lý + TTL xóa state của các cửa sổ đã đóng quá hạn chấp nhận dữ liệu trễ; phần điều chỉnh rất muộn đi theo đường batch sửa bù.

</details>

</details>

## Q151 · Chuyên sâu

**Sau khi triển khai tính năng phân bổ voucher mới, tổng GMV không đổi nhưng tỷ lệ hủy đơn của nhóm người dùng mới tăng gấp đôi. Điều tra thế nào trong 10 phút?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Chạy **two-track check**: (1) *Lỗi dữ liệu:* tracking event `order_cancelled` có bị phát hai lần hoặc đổi logic ánh xạ trạng thái ở bản release mới không? (2) *Vấn đề thật:* phân rã theo phân khúc (`platform`, `payment_method`, `voucher_code`, `seller_type`, giờ triển khai) để xem có nhóm cụ thể lỗi checkout/áp voucher hay hết hàng sau khi giữ đơn không.

<details>
<summary>Hỏi tiếp — Nếu thấy lỗi nằm ở 1 voucher code hết lượt quá nhanh?</summary>

Trình bày rõ bằng chứng (tỷ lệ tăng tập trung ở mã V-X lúc giờ Y), đề xuất team Product kiểm tra race condition/quota voucher thay vì vội rollback toàn bộ tính năng.

</details>

</details>

## Q152 · Chuyên sâu

**Trong kỳ 12.12, một pipeline Airflow downstream bị kẹt 2 giờ do quá tải hàng đợi. Bạn xếp thứ tự phục hồi và chặn hiệu ứng domino thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Phân hạng DAG theo độ quan trọng (**Tier 0:** thanh toán/đối soát/seller payout; **Tier 1:** dashboard điều hành chiến dịch; **Tier 2:** phân tích dài hạn/ML training). Tạm dừng Tier 2, giới hạn `max_active_runs` để tránh 20 run backfill cùng đạp đổ kho, chạy phục hồi theo thứ tự thời gian an toàn rồi mới mở lại toàn bộ khi backlog về ngưỡng ổn định.

<details>
<summary>Hỏi tiếp — Bài học ngăn tái diễn sau kỳ sale lớn?</summary>

Kiểm tải trước sự kiện (capacity drill ở mức 2–3× tải dự kiến), tách pool/cluster theo Tier và thiết lập circuit-breaker tự động tạm hoãn job nặng phi khẩn cấp khi độ trễ Tier 0 tăng.

</details>

</details>

## Tự đánh giá

Điểm ăn tiền ở sàn thương mại điện tử quy mô lớn là **tối ưu Spark skew, tránh fan-out voucher/order, xử lý CDC delete/cutoff và phân tầng SLA khi đột biến tải**. Ôn [CDC và replay](../../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md) và [Spark reliability/skew](../../04_Data_Processing/02_Spark/manual/03_reliability_performance_streaming.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
