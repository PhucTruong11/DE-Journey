# 09 · Stock_Prediction trong một ca vận hành

**Tình huống minh họa** — vừa qua 11:00 UTC. Người phân tích hỏi vì sao không thấy nến BTC 11:00, tại sao giá trên hai sàn khác nhau và vì sao phí 7 ngày còn trống. Ba yêu cầu cần ba bằng chứng khác nhau. Chưa có lý do để chạy lại cả danh mục.

Mốc mã [b23dc73](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec). Phần có thể đối chiếu tới Silver. Điều kiện xuất báo cáo dưới đây là đề xuất để xây Gold và Serving sau này.

## Lần theo một khóa

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  P["Cần BTC tại cutoff 11:00 UTC"] --> I{"Cần dữ liệu nào?"}
  I -->|Giờ| B["Binance 1h · giờ mở cuối 10:00"]
  I -->|So sàn| K["Binance 1d và OKX 1Dutc · ngày đã đóng"]
  I -->|Phí| D["DefiLlama · thời điểm nhận của snapshot"]
  B --> R["Kiểm Raw, mapping và checksum"]
  K --> R
  D --> R
  R --> L["Bronze · khóa, partition và receipt"]
  L --> A["Audit và state từng mã"]
  L --> S["Silver · so khóa và receipt"]
  A --> V{"Đủ phạm vi cho câu hỏi?"}
  S --> V
  V -->|Có| O["Đủ điều kiện phân tích trong phạm vi đã kiểm"]
  V -->|Không| X["Ghi lý do thiếu hoặc cần xem xét"]
```

## Quy trình theo từng bước

| Bước | Đọc ở đâu? | Kiểm điều gì trước khi chuyển bước? |
| --- | --- | --- |
| 1. Chốt danh mục | Seed và phiên bản mapping | Đúng venue, cặp spot USDT, listing, khoảng hiệu lực và loại thực thể. Ghi rõ trường hợp chưa cấu hình |
| 2. Chốt cửa sổ | [Batch runner](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/batch_runner.py) | Giờ mở, biên cuối loại trừ, lookback và watermark từng mã. Ghi riêng cutoff của job với giờ gửi HTTP |
| 3. Kiểm nguồn | Raw và manifest | Có đúng trang cần lấy, lỗi HTTP cuối cùng, checksum và receipt gốc. Retry 429 thành công vẫn cần kiểm phủ thời gian |
| 4. Kiểm chuẩn hóa | [Validator](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/validator.py) | Nến đã đóng, timestamp đúng biên, OHLCV hợp lệ, khớp đơn vị và không có hai giá khác nhau trong cùng khóa của lô |
| 5. Kiểm ghi | [Lake writer](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/common/lake_writer.py) và báo cáo audit | Đúng dataset và ngày UTC, số dòng thêm, sửa, chỉ đổi metadata và bỏ qua. Đối chiếu file với state sau commit |
| 6. Kiểm model | DuckDB, dbt Bronze và Silver | So hai chiều theo khóa và receipt, giá trị từng trường, cờ orderflow, trạng thái từng metric. Kiểm target và selection |
| 7. Quyết định | Báo cáo theo tập mã đủ điều kiện | Nêu rõ mẫu số, mã bị loại, lý do và thời điểm chốt. Một trường lỗi chỉ chặn sản phẩm cần trường đó nếu hợp đồng cho phép |

## A. Thiếu nến hay nhìn sai mốc?

Với cutoff 11:00, nến giờ mở 11:00 chỉ kết thúc lúc 12:00. Nến cần tìm trước tiên là 10:00. Nếu watermark cũ là 07:00 và lookback 3 giờ thì [cửa sổ thông thường](../06_Ingestion_And_Modeling/README.md) có 7 mốc từ 04:00 tới 10:00. Đừng dùng số dòng vật lý để xác nhận đủ giờ.

```sql
WITH expected AS (
  SELECT bar_ts
  FROM generate_series(
    TIMESTAMPTZ '2026-12-13 04:00:00+00',
    TIMESTAMPTZ '2026-12-13 10:00:00+00',
    INTERVAL '1 hour'
  ) AS hours(bar_ts)
), observed AS (
  SELECT TIMESTAMPTZ '2026-12-13 00:00:00+00' + h * INTERVAL '1 hour' AS bar_ts
  FROM (VALUES (4), (5), (6), (7), (9), (9), (10)) AS raw(h)
), counts AS (
  SELECT bar_ts, COUNT(*) AS n FROM observed GROUP BY bar_ts
)
SELECT COALESCE(e.bar_ts, c.bar_ts) AT TIME ZONE 'UTC' AS hour_utc,
       COALESCE(c.n, 0) AS observed_rows,
       CASE WHEN e.bar_ts IS NULL THEN 'outside'
            WHEN c.n IS NULL THEN 'missing' ELSE 'duplicate' END AS finding
FROM expected e FULL OUTER JOIN counts c ON e.bar_ts = c.bar_ts
WHERE e.bar_ts IS NULL OR c.n IS NULL OR c.n <> 1
ORDER BY hour_utc
```

Ví dụ DuckDB cho 7 dòng, MAX đúng 10:00, nhưng **08:00 thiếu và 09:00 trùng**. Chỉ 5/7 mốc có đúng một dòng. Khi áp dụng cho nhiều mã, thêm symbol, venue và interval vào lưới và JOIN. Lấy khoảng kỳ vọng độc lập với MIN/MAX quan sát. Với mã mới niêm yết, tách thời gian trước listing và ngày đầu giao dịch một phần.

- **Raw thiếu 08:00** — kiểm biên trang và phản hồi nguồn. Replay cùng Raw không thể sinh ra giao dịch chưa nhận.
- **Raw có, Bronze thiếu** — kiểm nến chưa đóng tại lúc nhận, cấu trúc payload và quarantine. Tránh điền giá giả để lấp lỗ.
- **Bronze đủ, Silver thiếu** — kiểm đường dẫn lake, lần build và nhánh selection. Nếu có cùng khóa nhưng giá khác, so receipt và phiên bản parser.
- **Silver đủ, người đọc vẫn thấy thiếu** — kiểm timezone, quy tắc lọc ngày, biên cuối và phiên dữ liệu của consumer.

## B. Giá khác nhau có phải lỗi nạp?

Kiểm từng nguồn độc lập trước. Với Binance, dùng 24 nến giờ duy nhất để so nến ngày cùng sàn. Với hai sàn, ghép đúng cặp và ngày UTC đã đóng, chỉ dùng dữ liệu trong giai đoạn cả hai có thể giao dịch. [Quy tắc dự án](../03_Grain_And_Metrics/README.md) lấy trị tuyệt đối chênh lệch chia cho Binance. Hai giá 100 và 101 lệch đúng 1%, còn 100 và 98 lệch 2% cần xem xét. Không thay giá chính chỉ vì thấy cờ này.

**Nếu có 23 nến giờ**, ghi “không đủ điều kiện kiểm rollup”. Nếu OKX thiếu mapping, ghi “chưa cấu hình nguồn đối chiếu”. Hai trường hợp đều có thể không sinh mismatch. Số ngày thực sự được kiểm phải đi cùng số ngày lệch.

## C. Có thể dùng phí cho báo cáo tuần không?

Ví dụ dưới đây mô phỏng kiểm điều kiện vào báo cáo sau Silver. Giả định mã A–D đều có giá hợp lệ, cùng phạm vi giao thức giữa hai lần nhận, cùng biên tuần nguồn và đã chọn một dòng mỗi mã. Cutoff là 12/12 lúc 11:00 UTC. Dữ liệu đầu vào minh họa là lịch sử đã lưu theo phiên.

```sql
WITH fees(symbol, previous_usd, current_usd, fees_7d_status, received_at) AS (
  VALUES ('A', 1000, 600, 'ok',      TIMESTAMPTZ '2026-12-12 10:10:00+00'),
         ('B', 1000, NULL,'partial', TIMESTAMPTZ '2026-12-12 10:20:00+00'),
         ('C',    0, 600, 'ok',      TIMESTAMPTZ '2026-12-12 10:30:00+00'),
         ('D', 1000, 600, 'ok',      TIMESTAMPTZ '2026-12-12 11:01:00+00')
), checked AS (
  SELECT *,
    CASE WHEN received_at IS NULL OR received_at > TIMESTAMPTZ '2026-12-12 11:00:00+00'
           THEN 'not_known'
         WHEN fees_7d_status IS DISTINCT FROM 'ok' OR current_usd IS NULL
           THEN 'incomplete'
         WHEN previous_usd IS NULL OR previous_usd <= 0 THEN 'no_base'
         ELSE 'eligible' END AS reason
  FROM fees
)
SELECT symbol, reason,
       CASE WHEN reason = 'eligible'
            THEN ROUND(100.0 * (current_usd - previous_usd) / NULLIF(previous_usd, 0), 2)
       END AS change_pct
FROM checked ORDER BY symbol
```

Chỉ A đủ điều kiện, phí giảm 40%. B có tổng thiếu. C có giá trị kỳ trước hợp lệ bằng 0 nên không tính phần trăm. D đến sau cutoff. Trong dữ liệu thật, kiểm thêm trạng thái của kỳ trước, thời điểm nhận ở cả hai kỳ và phiên bản mapping. Nếu D đã có một phiên hợp lệ trước 11:00, cần tìm phiên đó trong lịch sử theo quy tắc độ mới. Lọc trên bảng chỉ còn bản nhận mới nhất có thể làm mất phiên cũ.

## Khi nào đóng sự cố?

Ghi khoảng UTC và tập khóa, bằng chứng phải thu bổ sung, số khóa trước/sau, trạng thái từng phép kiểm và phiên đã được đọc lại. Nếu sửa nến cũ, kiểm watermark không lùi và các kỳ phụ thuộc được tính lại. Nếu chỉ sửa parser mà receipt gốc giữ nguyên, [điều kiện incremental](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver/stg_ohlcv_1h.sql) có thể bỏ qua khóa cũ. Cần kế hoạch dựng lại có phiên bản và đối soát, giữ nguyên thời điểm nhận gốc.

[Chất lượng và replay](../07_Quality_And_Recovery/README.md) · [So với LapLapTech](../../07_LapLapTech_Pipeline/09_Operations/README.md) · [Nếu cần cảnh báo 5 phút](../../04_Data_Processing/06_Flink/manual/01_trade_window_recovery.md) · [Mục lục](../README.md)
