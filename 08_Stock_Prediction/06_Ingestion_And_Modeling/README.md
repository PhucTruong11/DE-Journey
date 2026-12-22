# 06 · Theo một nến BTC từ API đến bảng phân tích

## Bắt đầu bằng bốn mốc thời gian

Giả sử job hourly chốt lúc **11:00 UTC ngày 13/12/2026**, watermark Binance 1h của BTC là 07:00. Mốc này lưu **giờ mở** của nến cuối đã ghi nhận thành công. [Cấu hình](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/config/pipeline.yaml) cho lookback 3 giờ. Khi không chỉ định đầu cửa sổ, [make_context](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/batch_runner.py) lấy giá trị nhỏ hơn giữa `watermark − lookback` và `end − step`.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["04, 05, 06, 07 · đọc lại"] --> B["08, 09, 10 · ba nến mới"]
  B --> C["11:00 · biên phải loại trừ"]
  C --> D["11:05 · ví dụ thời điểm nhận"]
  D --> E{"Kiểm tra và audit đạt?"}
  E -->|Có| F["Watermark 10:00"]
  E -->|Không| G["Giữ mốc cũ để kiểm tra"]
```

Cửa sổ `[04:00, 11:00)` có bảy mốc, trong đó bốn mốc được đọc lại vì gồm chính 07:00. Thu đủ ở cả 5 mã sẽ có 15 nến mới và 20 nến cũ cần so. Lần khởi tạo dùng 168 giờ hoặc 365 ngày. Nến ngày có lookback 5 ngày. Nếu nguồn sửa nến 02:00, lần này sẽ bỏ qua. Cần đối soát sâu hơn và backfill giới hạn theo khoảng bị ảnh hưởng.

## Từ phản hồi đến dòng có kiểu

| Bước | Hợp đồng cần giữ | Lỗi dễ lọt |
| --- | --- | --- |
| Phân trang | Binance tiến theo bước nến, biên cuối yêu cầu đến `end − 1 ms`. OKX đi lùi theo mốc nhỏ nhất. Kiểm cursor có tiến và giới hạn số trang. | Lặp trang nhưng vẫn nhận HTTP 200. |
| Raw | Lưu envelope JSONL.gz gồm body mã hóa base64, SHA-256 của byte sau giải mã HTTP, trước parse và metadata lần nhận. | Ghi lại JSON sau khi parse có thể đổi biểu diễn số. Bỏ HTTP 429 làm mất dấu retry. |
| Giờ đóng | Binance 12 trường, timestamp đóng bằng giờ mở cộng bước trừ 1 ms. Receipt phải muộn hơn mốc đóng. OKX 9 trường, `1Dutc`, `confirm=1`, receipt từ biên kết thúc trở đi. | Dùng ngày theo múi giờ khác hoặc lấy nến đang hình thành. |
| Giá và lượng | OHLC dương, `low ≤ min(open, close) ≤ max(open, close) ≤ high`. Lượng hữu hạn, không âm. So lượng taker với tổng cùng đơn vị. Lưu Decimal(38,18). | Ép float trước Decimal hoặc so BTC với USDT. Quá 20 chữ số phần nguyên cần xử lý riêng. |
| Truy vết | Giữ `_ingested_at` theo receipt gốc, `_run_id`, `_raw_file`, `_body_sha256`. | Gán giờ replay làm receipt mới có thể khiến dữ liệu cũ thắng bản điều chỉnh. |

Xem [Raw](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/ingestion_design.md#xem-raw-btc), [provider](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/providers/market.py), [validator](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/validator.py) và [schema](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/schemas.py). Nếu nhà cung cấp hoán đổi vị trí hai trường số, cả hai vẫn có thể hợp lệ về kiểu. Cần giữ fixture theo phiên bản payload, thử bất biến chéo và đối chiếu rollup trước khi đổi parser.

## Xử lý trùng và sửa dữ liệu đến muộn

Trong **cùng batch**, ba bản A, A, B có cùng khóa nhưng B khác giá khiến khóa bị xung đột. Cách an toàn là đưa cả nhóm vào quarantine. Khi thiếu mốc giờ hoặc có dòng bị loại, các dòng hợp lệ vẫn có thể xuống Bronze nhưng task lỗi không tiến watermark. Nếu mốc cuối mà nguồn trả về trễ hơn kỳ đóng kỳ vọng quá 3 giờ theo cấu hình, validator gắn trạng thái `stale` và không trả dòng để ghi.

Giữa **hai lần nhận**, [merge](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/common/lake_writer.py) xét thứ tự receipt.

| Dòng đến so với dòng đã lưu | Hành vi |
| --- | --- |
| Receipt cũ hơn | Bỏ qua, kể cả khi replay chạy hôm nay |
| Cùng receipt và cùng nội dung | Giữ nguyên |
| Cùng receipt nhưng giá khác nhau | Báo xung đột vì không xác định được phiên bản thắng |
| Receipt mới hơn, nghiệp vụ giữ nguyên | Làm mới metadata, phân biệt với thêm nến |
| Receipt mới hơn, nghiệp vụ thay đổi | Thay bản hiện hành, xác định các báo cáo sử dụng kỳ bị sửa |

**Ví dụ đề xuất cho downstream** — Nếu giá đóng ngày D được điều chỉnh, lợi suất một ngày của D và D+1 có thể cùng đổi. Cửa sổ 7 ngày kéo theo các ngày kế tiếp tùy công thức. Xây lại theo phạm vi phụ thuộc của metric, tránh chỉ sửa đúng partition nguồn.

## Nhánh DefiLlama và đường đi tiếp theo

Snapshot lấy ngày UTC theo lần nhận muộn nhất của nhóm phản hồi protocols, chains, fees, revenue. Nếu ba phản hồi đến trước nửa đêm và một đến sau, giữ chi tiết nguồn để nhận ra độ lệch. Với JUP trong [lượt nghiệm thu](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/reports/phase-1a-acceptance-2026-12-05.md), phí 24h partial nhưng 7d và 30d đủ. Không suy ra phí một ngày bằng cách chia phí tuần cho bảy.

| Lớp | Đầu vào → đầu ra | Điều kiện chuyển tiếp |
| --- | --- | --- |
| [Bronze hiện có](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/bronze) | Parquet → `brz_ohlcv_1h`, `brz_ohlcv_1d`, `brz_okx_ohlcv_1d`, `brz_defillama_daily` | Kiểm schema, ngày partition và khóa. View đọc từ macro. |
| [Silver hiện có](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver) | `ref('brz_ohlcv_1d')` → `stg_ohlcv_1d` và nhánh riêng cho OKX, 1h, fundamental | Chuẩn hóa ngày UTC, tỷ lệ mua chủ động và trạng thái bảy metric. Kiểm từng khóa với Bronze. |
| [Gold đề xuất](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/gold) | `fact_price_daily`, `fact_protocol_fundamental`, `feature_orderflow_1h` → phân tích theo kỳ | Tránh nhân dòng, kiểm phiên bản mapping, lọc theo thời điểm đã biết dữ liệu, công bố kèm độ phủ. |

Bronze hiện giữ bản thắng theo khóa. Muốn tái tạo báo cáo như lúc 11:05 sau khi đã nhận correction 12:00, cần các phiên đã lưu hoặc dựng lại từ Raw đúng receipt. Lọc bản hiện hành theo `_ingested_at <= cutoff` có thể làm biến mất cả dòng cũ.

## Hai bản cùng giờ mở đi qua Silver

[Model nến giờ](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver/stg_ohlcv_1h.sql) chọn chiến lược `delete+insert` và dừng khi schema thay đổi ngoài dự kiến. Trong lần incremental, model nối trái Bronze với bảng đích theo khóa nến. Chỉ khóa chưa có hoặc dòng có `_ingested_at` **mới hơn** đích đi tiếp. [Model fundamental](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver/stg_protocol_fundamental.sql) áp dụng cùng quy tắc với khóa `symbol, snapshot_dt`, đồng thời tách `fees_7d_status` và các trạng thái khác từ JSON.

| Tình huống minh họa cho nến BTC 10:00 | Kết quả tại Silver |
| --- | --- |
| Chưa có khóa, nhận lúc 11:05 | Thêm một dòng |
| Replay đúng receipt 11:05 | Bỏ qua. Xung đột giá cùng receipt phải được chặn khi ghi Bronze |
| Nguồn sửa nến 10:00, nhận lúc 12:00 | Thay cùng khóa dù giờ mở không đổi |
| Bản mới chỉ đổi metadata | Receipt mới vẫn qua bộ lọc. Đếm riêng thay đổi giá |
| Một khóa biến mất khỏi Bronze | Không có dòng đầu vào để xóa khóa ở Silver. Đối soát hai chiều cần phát hiện chênh lệch |

Bộ lọc này tìm được correction ở ngày cũ **nếu ingestion đã thu được correction đó**. Khi nguồn sửa ngoài lookback và Bronze chưa cập nhật, quét lại toàn bộ Bronze vẫn cho kết quả cũ.

### Hai dimension bổ sung điều gì?

- [snap_dim_asset](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/snapshots/snap_dim_asset.sql) theo dõi thay đổi các cột cấu hình của seed theo symbol. [dim_asset](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver/dim_asset.sql) biểu diễn hiệu lực bằng `valid_from`, `valid_to` và `is_current`. Lịch sử này nói về mapping đã quan sát. Muốn biết giá nến trước một correction vẫn cần Raw hoặc phiên dữ liệu đã lưu.
- [dim_time_spine_1h](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver/dim_time_spine_1h.sql) sinh từng giờ giữa MIN và MAX quan sát của cả bảng. Ghép với từng mã còn hiệu lực để tìm lỗ hổng. Nếu mọi mã đều thiếu đúng giờ cuối, MAX cũng lùi theo. Cần đối chiếu biên cuối độc lập từ cutoff.

[Toàn bộ case study](../README.md) · [Đối chiếu LapLapTech](../../07_LapLapTech_Pipeline/06_Ingestion_And_Modeling/README.md) · [Tiếp theo → Chất lượng và phục hồi](../07_Quality_And_Recovery/README.md)
