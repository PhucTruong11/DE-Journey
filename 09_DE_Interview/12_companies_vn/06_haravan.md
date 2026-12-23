# Haravan · đồng bộ đơn đa kênh, tồn kho và tối ưu chi phí cloud

Theo tài liệu công khai của [Haravan](https://www.haravan.com/) và case study đám mây trên [Google Cloud](https://cloud.google.com/), nền tảng thương mại đa kênh phục vụ bán hàng qua web, mạng xã hội và POS với lưu lượng tăng mạnh vào các kỳ khuyến mãi lớn, tích hợp Google Cloud/BigQuery và đồng bộ ERP/tồn kho qua API.

**Đề mô phỏng (Nhóm A · công ty vừa/tăng trưởng nội địa).** Một cửa hàng dùng đồng thời web, social và POS. Mỗi kênh đẩy đơn qua webhook (có thể lặp hoặc gửi lại phiên bản mới), cùng chia sẻ một kho tổng. Bảng, số liệu và giả định bên dưới dùng để tự luyện.

## Q113 · Cơ bản

**Khách đặt trên web 1 chiếc áo, nhưng tồn kho hiển thị giảm 2. Bạn phân biệt lỗi đồng bộ với lỗi báo cáo thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đối chiếu `order_id` qua 3 lớp: sự kiện gốc từ kênh bán, bản ghi đã trừ kho tại hệ thống tồn kho và bảng mart phân tích. Nếu kho chỉ ghi 1 giao dịch trừ mà mart báo 2 thì lỗi nằm ở ETL/JOIN; nếu cả kho có 2 lần trừ cùng `order_id` thì lỗi do webhook retry thiếu idempotency key.

<details>
<summary>Hỏi tiếp — Nếu chỉ còn 1 sản phẩm cuối mà web và POS cùng bán trong 1 giây?</summary>

Đó là bài toán concurrency ở hệ OLTP, không giải bằng pipeline báo cáo. Kho cần kiểm soát tồn nguyên tử (lock/transaction/conditional update) và phát event kết quả đã chấp nhận hoặc từ chối bán cho kênh thua.

</details>

</details>

## Q114 · Cơ bản

**Khi nào một công ty SaaS tầm vừa nên dùng BigQuery + dbt + cron thay vì dựng cụm Spark và Kafka?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Khi dữ liệu ở mức vài chục GB/ngày, báo cáo theo lô (15 phút đến hằng ngày) đáp ứng quyết định và team nhỏ không có người trực cụm phân tán. Dùng managed warehouse giảm công vận hành và tránh chi phí nền cố định.

<details>
<summary>Hỏi tiếp — Dấu hiệu nào buộc bạn nâng cấp lên streaming/Spark?</summary>

Khi độ trễ nghiệp vụ xuống dưới vài phút (ví dụ cảnh báo oversell liên kênh) hoặc chi phí quét/biến đổi vượt rõ chi phí vận hành engine chuyên dụng, kèm tải thực đo được.

</details>

</details>

## Q115 · Ứng dụng · SQL

**Viết SQL tính `net_units` đã thanh toán theo từng kênh (`pos`, `social`, `web`). Webhook có thể lặp hoặc gửi bản cập nhật `version` mới chuyển sang `cancelled`. Kênh chỉ có đơn hủy vẫn phải hiện `0`.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB: `pos = 4`, `social = 0`, `web = 1`.

```sql
WITH raw_orders(channel, ext_id, version, qty, status) AS (
  VALUES
    ('web',    'W1', 1, 2, 'paid'),
    ('web',    'W1', 1, 2, 'paid'),
    ('web',    'W1', 2, 1, 'paid'),
    ('social', 'S1', 1, 3, 'paid'),
    ('social', 'S1', 2, 3, 'cancelled'),
    ('pos',    'P1', 1, 4, 'paid')
), latest AS (
  SELECT channel, ext_id, qty, status
  FROM raw_orders
  QUALIFY ROW_NUMBER() OVER (PARTITION BY channel, ext_id ORDER BY version DESC) = 1
)
SELECT channel, SUM(CASE WHEN status = 'paid' THEN qty ELSE 0 END) AS net_units
FROM latest
GROUP BY channel
ORDER BY channel;
```

<details>
<summary>Hỏi tiếp — Lọc `WHERE status = 'paid'` trước `QUALIFY` sẽ sai ở đâu?</summary>

Nếu lọc trước, dòng `social/S1 version=2 (cancelled)` bị loại khỏi cửa sổ, `version=1 (paid)` thắng lại và kênh `social` báo nhầm `3` thay vì `0`.

</details>

</details>

## Q116 · Ứng dụng

**Vào ngày mega-sale, đơn hàng tăng gấp 10 lần và hóa đơn BigQuery tháng tăng vọt dù dung lượng lưu gần như không đổi. Bạn kiểm tra 3 chỗ nào đầu tiên?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Kiểm tra job nào quét nhiều byte nhất qua query metadata: (1) truy vấn `SELECT *` hoặc thiếu partition pruning theo ngày, (2) model dbt `table` full-refresh chạy quá dày (mỗi 5 phút thay vì incremental), (3) dashboard BI tự refresh liên tục không có cache/pre-aggregation.

<details>
<summary>Hỏi tiếp — Cắt chi phí xong có được hy sinh độ đúng không?</summary>

Không. Chỉ hạ tần suất refresh hoặc giữ cache cho báo cáo ít khẩn cấp, giữ nguyên partition, lookback đủ cho đơn cập nhật muộn và đối soát số tiền cuối ngày.

</details>

</details>

## Q117 · Ứng dụng

**Một cửa hàng phản ánh doanh thu trên app quản trị khác với ERP kế toán đúng 15 đơn cuối tháng. Bạn dựng bảng đối soát tối thiểu thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Chốt cùng múi giờ, kỳ ghi nhận (ngày đặt vs ngày thanh toán vs ngày xuất hóa đơn), quy tắc phí ship/voucher và tiền tệ. Sau đó so hai chiều theo `order_id` để tách thành 3 nhóm: thiếu ở ERP, dư ở ERP, và khớp mã nhưng lệch tiền.

<details>
<summary>Hỏi tiếp — Làm sao tránh đẩy việc đối soát lặp lại sang con người mỗi tháng?</summary>

Tự động hóa job đối soát hằng ngày ở ngưỡng chi phí nhỏ, chỉ gửi danh sách mã lệch có `delta_vnd != 0` và gắn chủ xử lý rõ ràng thay vì đợi khóa sổ cuối tháng.

</details>

</details>

## Q118 · Chuyên sâu

**Bạn thiết kế multi-tenant analytics cho 50.000 shop khác nhau: shop nhỏ 20 đơn/tháng, shop lớn 500.000 đơn/tháng. Partition/cluster thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Không partition theo `shop_id` vì vượt giới hạn số partition và tạo quá nhiều shard rỗng. Partition theo ngày (ví dụ `order_date`) và cluster theo `(shop_id, order_date)` hoặc `(tenant_tier, shop_id)` để lọc nhanh từng shop trong ngày mà vẫn giữ file lớn ổn định.

<details>
<summary>Hỏi tiếp — Một vài shop cực lớn làm chậm truy vấn chung của shop khác?</summary>

Tách tài nguyên compute (slot/queue/BI cache) theo nhóm hoặc đẩy mart pre-aggregated theo ngày cho shop lớn; không cấp phát quyền truy cập xuyên tenant thiếu filter cứng `shop_id`.

</details>

</details>

## Q119 · Chuyên sâu

**Webhook từ sàn mạng xã hội đột nhiên đổi format trường `discount_amount` từ số nguyên sang object `{amount, currency}`. Xử lý sao để không sập toàn bộ pipeline các kênh còn lại?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Cô lập parser theo từng nguồn/kênh. Khi validation phát hiện schema drift, giữ nguyên payload gốc ở Raw, đẩy bản ghi không parse được vào `quarantine` kèm `source`, `schema_version`, `error_reason`, vẫn để kênh web/POS chạy bình thường và bật cảnh báo độ phủ cho kênh social.

<details>
<summary>Hỏi tiếp — Sửa parser xong thì replay bằng cách nào?</summary>

Đọc lại đúng dải batch từ Raw của kênh social bị ảnh hưởng, cập nhật bảng Silver/Gold bằng thao tác idempotent và đối soát tổng tiền trước khi gỡ nhãn cảnh báo thiếu dữ liệu.

</details>

</details>

## Q120 · Chuyên sâu

**CEO muốn một trợ lý AI tự tóm tắt "hôm qua bán chạy nhất gì" cho từng chủ shop trên app. Rủi ro lớn nhất về dữ liệu là gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Hai rủi ro lớn nhất: (1) **rò rỉ chéo tenant** (shop A hỏi nhưng truy xuất nhầm số liệu/embedding của shop B), và (2) **sai định nghĩa nghiệp vụ** (gọi đơn chưa trả tiền hoặc đã hủy là "bán chạy"). Giải pháp là buộc AI gọi API/tool trỏ vào bảng mart đã khóa cứng `shop_id` từ token xác thực, kèm `as_of` và quy tắc lọc đơn hợp lệ.

<details>
<summary>Hỏi tiếp — Kiểm thử sao trước khi mở cho 100% shop?</summary>

Chạy test tự động đa tài khoản (tài khoản A cố hỏi mã đơn của B), so câu trả lời số với bảng mart Gold trên bộ câu hỏi chuẩn và giữ nút phản hồi/trích dẫn dữ liệu gốc.

</details>

</details>

## Tự đánh giá

Điểm ăn tiền ở công ty vừa và tăng trưởng là **chọn giải pháp gọn, rẻ, dễ bảo trì nhưng vẫn chặt về khóa, chi phí và cách ly tenant**. Ôn [chọn stack](../../05_System_Design_And_Ops/manual/06_selecting_a_stack.md) và [BigQuery](../../02_Data_Storage/07_BigQuery/manual/README.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
