# VinFast · telemetry xe điện, Data Products và ngữ cảnh cho trợ lý AI

**[Luyện 3 vòng · Kiến trúc, tải trạm sạc, SQL và Python](rounds/06_vinfast.md)**

Dựa trên các tin tuyển dụng Data Engineer công khai của VinFast (tham khảo tổng hợp JD thị trường trong lộ trình học tập): hệ sinh thái xe điện và trợ lý ảo đòi hỏi nền tảng **Airflow 3 (MWAA), Spark/PySpark (EMR Serverless), ClickHouse (MergeTree), dbt, AWS (S3/IAM)** theo kiến trúc Medallion, xây các Data Products (`Vehicle360`, `Mobility360`, `Customer360`, `Charging360`, `Service360`) và cung cấp ngữ cảnh an toàn cho AI (bao gồm MCP server).

**Đề mô phỏng (Nhóm B/D · tập đoàn EV & IoT quy mô lớn).** Không suy ra kiến trúc nội bộ từ bài tập này; toàn bộ số liệu và tình huống đều là giả định luyện tập.

## Q137 · Cơ bản

**Một trạm sạc gửi chỉ số điện năng cộng dồn 10 giây một lần; thỉnh thoảng mất mạng rồi gửi dồn một lúc. Grain và khóa chính của bảng raw vs bảng phiên sạc là gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Ở **Raw**: grain là *một lần nhận thông điệp* (`receipt_id`, kèm `charger_id`, `event_time`, `received_at`, `payload`). Ở **bảng đọc sạch (Silver)**: khử trùng theo `(charger_id, event_time, seq_no)`. Ở **phiên sạc (Charging360)**: grain là *một phiên sạc duy nhất* (`session_id`), nối các mốc bắt đầu, cập nhật và kết thúc.

<details>
<summary>Hỏi tiếp — Vì sao không lấy `received_at` thay cho `event_time` để dựng phiên sạc?</summary>

Khi trạm sạc mất mạng rồi gửi bù, hàng loạt bản ghi cách nhau 30 phút có thể có cùng `received_at` trong vài giây — sắp xếp theo `received_at` sẽ tính sai hoàn toàn thời lượng sạc và thứ tự mốc.

</details>

</details>

## Q138 · Cơ bản

**Vì sao dữ liệu telemetry xe điện thường đi qua ClickHouse MergeTree thay vì chỉ nằm trong PostgreSQL OLTP?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Telemetry là dữ liệu time-series ghi liên tục khối lượng lớn, truy vấn phân tích thường đọc vài cột trên khoảng thời gian dài. ClickHouse lưu dạng cột, nén rất tốt và tối ưu quét/tổng hợp theo `ORDER BY` key mà không cạnh tranh tài nguyên giao dịch với hệ thống vận hành xe.

<details>
<summary>Hỏi tiếp — Cẩn thận bẫy nào khi dùng `ReplacingMergeTree` để khử trùng?</summary>

Việc gộp bản trùng diễn ra nền (asynchronous background merge), không đảm bảo đã gộp ngay lúc truy vấn. Cần `FINAL` (có chi phí) hoặc dedup rõ ràng theo version trong query/view nếu yêu cầu số liệu chính xác tuyệt đối tức thời.

</details>

</details>

## Q139 · Ứng dụng · SQL

**Viết SQL tính `valid_delta_kwh` và số lần `reset_count` cho một trụ sạc có bản ghi đến trùng `version` cũ và một lần đồng hồ reset về `10`.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB: `CH1 → valid_delta_kwh = 65` (`20 + 25 + 20`, bỏ qua bước nhảy âm `145 → 10`), `reset_count = 1`.

```sql
WITH meter(charger_id, ts_min, ver, kwh_cum) AS (
  VALUES
    ('CH1', 0,  1, 100),
    ('CH1', 10, 1, 125),
    ('CH1', 10, 2, 120),
    ('CH1', 20, 1, 145),
    ('CH1', 30, 1,  10),
    ('CH1', 40, 1,  30)
), clean AS (
  SELECT charger_id, ts_min, kwh_cum
  FROM meter
  QUALIFY ROW_NUMBER() OVER (PARTITION BY charger_id, ts_min ORDER BY ver DESC) = 1
), deltas AS (
  SELECT
    charger_id,
    ts_min,
    kwh_cum,
    LAG(kwh_cum) OVER (PARTITION BY charger_id ORDER BY ts_min) AS prev_kwh
  FROM clean
)
SELECT
  charger_id,
  SUM(CASE WHEN prev_kwh IS NULL THEN 0
           WHEN kwh_cum >= prev_kwh THEN kwh_cum - prev_kwh
           ELSE NULL END) AS valid_delta_kwh,
  COUNT(*) FILTER (WHERE prev_kwh IS NOT NULL AND kwh_cum < prev_kwh) AS reset_count
FROM deltas
GROUP BY charger_id;
```

<details>
<summary>Hỏi tiếp — Nếu đồng hồ thực sự reset rồi sạc tiếp 10 kWh mới trong cùng khoảng phút 20→30?</summary>

Khoảng reset không tự chứng minh được phần sạc trước hay sau khi về 0. Đánh dấu `is_meter_reset` vào bảng kiểm tra để đối chiếu với phiên sạc/log nguồn thay vì tự bịa `10 kWh`.

</details>

</details>

## Q140 · Ứng dụng

**Kiến trúc S3 Medallion kết hợp EMR Serverless + dbt + Airflow 3: làm sao dùng Data-aware Scheduling (Assets) mà vẫn tránh trigger sai khi mới nhận nửa lô telemetry?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Không phát sự kiện Asset mỗi khi có 1 file nhỏ mới rơi vào S3. Chỉ phát tín hiệu Asset ở task **đóng lô/manifest complete** sau khi kiểm đủ phân vùng/ngưỡng coverage hoặc cutoff. Bên tiêu thụ vẫn phải kiểm `batch_id`/`partition` cụ thể thay vì tin mù vào "vừa có sự kiện mới".

<details>
<summary>Hỏi tiếp — Nếu một trạm sạc bị mất kết nối thật sự suốt 2 giờ?</summary>

Phân biệt *pipeline thiếu file* với *thiết bị không gửi* qua heartbeat/ledger. Đánh dấu phạm vi trạm bị thiếu trên bảng `Charging360` thay vì chặn đứng toàn bộ báo cáo toàn quốc.

</details>

</details>

## Q141 · Ứng dụng

**Khi xây `Vehicle360` kết nối DMS (bán hàng), CRM (khách), trạm sạc và xưởng dịch vụ, khóa định danh nào dễ gây nhân dòng nhất?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Nối trực tiếp theo `customer_id` hoặc `phone` giữa `Vehicle`, `Charging` và `Service` sẽ tạo N×M ngay khi một khách sở hữu nhiều xe hoặc một xe đổi chủ. Cần lấy `vin` (mã khung xe) làm định danh xe, giữ bảng lịch sử sở hữu `vin × customer_id × valid_from/to` (SCD Type 2) và chỉ tổng hợp từng quy trình về grain chung trước khi ghép.

<details>
<summary>Hỏi tiếp — Một xe được bán lại từ khách A sang khách B giữa năm?</summary>

Phiên sạc và bảo dưỡng trước ngày sang tên thuộc lịch sử xe của khách A tại thời điểm đó (`valid_time`), không được gán ngược toàn bộ về khách B.

</details>

</details>

## Q142 · Chuyên sâu

**Nếu một buổi tối có 200.000 xe đồng loạt gửi dữ liệu OTA sau khi có bản cập nhật phần mềm, job EMR Serverless/Spark bị chậm và S3 phình file nhỏ. Bạn thiết kế gì để chịu tải?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đệm tải đỉnh qua message queue/staging theo lô (micro-batch), ghi Parquet kích thước mục tiêu 128–512 MB thay vì mỗi batch nhỏ một file, partition hợp lý (ví dụ `event_date` + bucket vừa phải thay vì `vin`), cấu hình autoscaling + giới hạn concurrency cho EMR Serverless và chạy compaction định kỳ nếu dùng Iceberg/Delta.

<details>
<summary>Hỏi tiếp — Làm sao giữ chi phí cloud không nổ bất thường khi đột biến?</summary>

Đặt trần worker/budget alert, tách queue ưu tiên cho cảnh báo an toàn xe khỏi telemetry phân tích không khẩn cấp và kiểm soát retention raw vs dữ liệu đã nén.

</details>

</details>

## Q143 · Chuyên sâu

**Trợ lý ảo trên xe gọi một MCP Server do team DE xây để trả lời: *"Tháng này xe tôi sạc hết bao nhiêu tiền?"* Bạn thiết kế ranh giới bảo mật và dữ liệu ra sao?**

<details>
<summary>Đối chiếu câu trả lời</summary>

MCP tool **không nhận SQL tự do từ LLM**. Nó chỉ mở hàm hẹp có schema tham số rõ (`month`, `vin`), xác thực **quyền sở hữu `vin` từ token phiên đăng nhập phía server** trước khi truy vấn bảng Gold `Charging360` đã đối soát, và trả kèm đơn vị tiền tệ, `as_of`, trạng thái các phiên chưa đồng bộ xong.

<details>
<summary>Hỏi tiếp — Một phiên sạc vừa kết thúc 30 giây trước chưa kịp chốt vào Gold?</summary>

Trả minh bạch "dữ liệu đã chốt đến mốc T; có thể chưa bao gồm phiên gần nhất" hoặc nối có kiểm soát với trạng thái nóng đã gắn nhãn `provisional`, không tự trộn hai mức độ chắc chắn.

</details>

</details>

## Q144 · Chuyên sâu

**Khi thay đổi định nghĩa "tỷ lệ trạm sạc sẵn sàng" trên `Charging360` (từ loại trừ bảo trì sang tính cả bảo trì có lịch), bạn triển khai thay đổi sao để không phá vỡ dashboard và AI Agent đang chạy?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Dùng **expand-and-contract**: thêm cột/metric phiên bản mới (`availability_v2`) song song bản cũ (`availability_v1`), ghi rõ định nghĩa trong contract/catalog, đối soát chênh lệch trên cùng kỳ lịch sử để báo stakeholders, chuyển dần BI + MCP tool sang v2 rồi mới deprecate v1 theo lịch đã hẹn.

<details>
<summary>Hỏi tiếp — Nếu không đối chiếu trước khi đổi thẳng v1?</summary>

Đường biểu đồ sẽ tụt đột ngột dù vận hành trạm không đổi — team điều hành tưởng sự cố diện rộng và AI Agent giải thích sai nguyên nhân.

</details>

</details>

## Tự đánh giá

Trọng tâm EV/IoT hiện đại là **event time vs received time, S3 Medallion + ClickHouse/Spark ở tải đỉnh, Data Products `360` theo SCD2 và MCP Server an toàn quyền**. Ôn [Airflow Assets](../../03_Orchestration_And_Deployment/01_Airflow/manual/04_assets_and_event_scheduling.md), [ClickHouse](../../02_Data_Storage/09_ClickHouse/manual/README.md) và [Agent/MCP](../../06_AI_ML_For_DE/manual/07_agents_and_mcp.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
