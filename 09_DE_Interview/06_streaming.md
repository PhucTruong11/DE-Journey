# 06 · Kafka, Flink và CDC

Chỉ ra phạm vi bảo đảm ở từng điểm chuyển giao. Một thông điệp đã đến broker, một cửa sổ đã đóng và một thông báo đã được gửi là ba sự kiện khác nhau.

## Q41 · Cơ bản

**Partition key, offset và business key khác nhau thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Partition key giúp định tuyến. Offset xác định vị trí trong một partition của topic. Business key nhận diện giao dịch nguồn. Một giao dịch gửi hai lần có thể có hai offset.

<details>
<summary>Hỏi tiếp — Muốn giữ thứ tự theo đơn hàng thì làm gì?</summary>

Thiết kế định tuyến ổn định theo order_id, kiểm version khi xử lý và tránh xử lý song song làm đảo kết quả. Xem lại cách định tuyến khi thay số partition.

</details>

</details>

## Q42 · Cơ bản

**Consumer group có 12 consumer và 8 partition của một topic. Bao nhiêu consumer nhận partition?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Theo cơ chế consumer group thông thường, tối đa 8 consumer có partition được gán đồng thời. Tối thiểu 4 consumer không có partition ở cấu hình này.

<details>
<summary>Hỏi tiếp — Tăng lên 16 partition có xử lý hết lệch tải không?</summary>

Không chắc. Một khóa nóng vẫn có thể tập trung ở một partition. Cần đo lag và tốc độ từng partition, xem có thể tách khóa mà vẫn giữ đúng thứ tự không.

</details>

</details>

## Q43 · Ứng dụng

**CDC khác polling theo updated_at ở điểm nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Polling quan sát trạng thái tại lúc đọc, dễ mất xóa cứng và thay đổi trung gian. CDC đọc chuỗi thay đổi trong phạm vi log được lưu, cần theo dõi vị trí, schema và khóa.

<details>
<summary>Hỏi tiếp — Nếu consumer dừng lâu hơn hạn giữ log?</summary>

Khoanh khoảng thiếu, lấy snapshot nhất quán cùng điểm nối log hợp lệ, dựng lại vùng bị ảnh hưởng và đối soát cả bản xóa trước khi chuyển đọc.

</details>

</details>

## Q44 · Ứng dụng

[W1–W4 · Tính mốc và xử lý bản sửa](19_watermark_cases.md#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang) · [C4 · Consumer đọc lại sau khi DB đã commit](20_decision_cases.md#c4--consumer-ghi-xong-rồi-chết-khách-nhận-thông-báo-hai-lần)

**Watermark batch và watermark event time khác nhau thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Trong batch, watermark thường là mốc tiến độ nạp đã xác nhận cho một nguồn hoặc khóa. Trong stream, watermark biểu thị tiến độ thời gian sự kiện theo chiến lược của hệ thống, dùng để kích hoạt tính toán theo thời gian.

<details>
<summary>Hỏi tiếp — Nếu một partition im lặng?</summary>

Nó có thể giữ mốc chung của operator. Kiểm heartbeat, phân biệt nguồn yên với mất kết nối, quy định idle timeout và cách xử lý lúc dữ liệu cũ quay lại.

</details>

</details>

## Q45 · Ứng dụng

**Cửa sổ [10:00,10:05) nhận thêm một event 10:04 sau lần phát đầu. Kết quả nên thay đổi thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Nếu còn trong hạn sửa, cập nhật tổng và phát phiên mới cùng khóa cửa sổ. Nếu state đã dọn, chuyển sang luồng xử lý muộn hoặc batch điều chỉnh theo hợp đồng.

<details>
<summary>Hỏi tiếp — Phiên 1 là 5, phiên 2 là 9. Vì sao sink lại ra 14?</summary>

Consumer cộng hai kết quả tích lũy. Cần phân biệt bản thay thế 9 với delta +4, kiểm phiên phát lại và bỏ bản cũ đến sau.

</details>

</details>

## Q46 · Chuyên sâu

**Có checkpoint thì gửi email đúng một lần được chưa?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Checkpoint phối hợp state và vị trí đọc trong phạm vi hỗ trợ. Email có thể gửi thành công trước khi checkpoint hoàn tất. Cần ID hiệu ứng, sổ chuyển giao và API nhận hỗ trợ idempotency hoặc tra kết quả.

<details>
<summary>Hỏi tiếp — Nếu dịch vụ gửi không có cả hai khả năng?</summary>

Không thể hứa chính xác một lần qua điểm mất phản hồi. Làm rõ ưu tiên trùng hay thiếu, đưa trạng thái chưa rõ vào quy trình đối chiếu.

</details>

</details>

## Q47 · Chuyên sâu

**Chọn TTL dedup 24 giờ cho luồng có replay bảy ngày. Rủi ro?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

ID cũ có thể đã mất khỏi state nên replay vượt 24 giờ bị tính lại. Đo phân bố độ trễ, thời hạn replay, chi phí lưu khóa và khả năng upsert ở đích.

<details>
<summary>Hỏi tiếp — Nếu 2.000 ID mới mỗi giây và mỗi ID tốn 80 byte trong 24 giờ?</summary>

Có 172,8 triệu ID, tối thiểu 13,824 GB thập phân trước overhead, replication và checkpoint. Cân nhắc replay vùng riêng rồi đối soát thay vì giữ bảy ngày trong RAM.

</details>

</details>

## Q48 · Chuyên sâu

**Một consumer ghi xong DB rồi chết trước khi commit offset. Lần sau xử lý thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Replay sẽ đọc lại record. Trong một giao dịch DB, ghi ID xử lý duy nhất cùng cập nhật nghiệp vụ. Nếu đã có ID và cùng nội dung, bỏ qua hiệu ứng. Chỉ xác nhận tiến độ liên tục sau commit.

<details>
<summary>Hỏi tiếp — Nếu cùng business ID nhưng payload sửa hợp lệ?</summary>

Khóa dedup cần version, lưu phiên mới nhất theo thực thể và quy tắc cho tombstone. Phân biệt thay đổi hợp lệ với trùng truyền tải.

</details>

</details>

## Tự đánh giá

Vẽ lại thời điểm ghi sink, lưu checkpoint và tiến offset. Đọc [ca cửa sổ 5 phút](../04_Data_Processing/06_Flink/manual/01_trade_window_recovery.md), [Kafka](https://kafka.apache.org/41/design/design/) và [Flink](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/).

[Mục lục](README.md) · [Tiếp theo · System design, độ tin cậy và chi phí](07_system_design_ops.md)
