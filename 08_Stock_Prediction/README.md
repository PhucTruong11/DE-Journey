# Crypto & DeFi · từ một nến đóng đến quyết định công bố báo cáo

[Luyện bảo vệ dự án · Q58, Q60, Q62–64](../09_DE_Interview/08_projects.md) · [Phỏng vấn mô phỏng về lịch sử và chuyển kho](../09_DE_Interview/11_mock_interviews.md)

**Giá tăng mà phí của giao thức lại giảm. Có nên đưa tài sản này vào danh sách cần nghiên cứu?** Trước khi tính điểm, hãy kiểm tra hai con số có cùng phạm vi, cùng kỳ và đã được biết tại thời điểm lập báo cáo chưa. Nếu nguồn chỉ trả phí của một phần giao thức, việc cần làm đầu tiên là xác minh độ phủ.

[Stock_Prediction](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/README.md) là dự án **Crypto & DeFi Quantamental Lakehouse** cho 50 tài sản thuộc 5 nhóm. Mục tiêu là ghép giá và khối lượng trên thị trường với hoạt động của chain hoặc giao thức. Tên thư mục dễ gợi liên tưởng đến mô hình dự báo cổ phiếu. Phần đã triển khai ở đây là pipeline dữ liệu.

Bản này tách [case gốc](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/case-study/README.md) thành tám chương, bổ sung chương 09 về vận hành và cập nhật theo [kiến trúc ở commit `b23dc73`](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/architecture.md). Chương 06 và 07 đi sâu vào Silver đã có mã sau lần phân tích đầu tiên.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["01 · Tài sản, sàn, giao thức"] --> B["02 · Báo cáo nào có thể công bố?"]
  B --> C["03 · Khóa, cửa sổ và mẫu số"]
  C --> D["04 · Chọn công cụ theo tải"]
  D --> E["05 · API → Raw → Parquet → dbt Bronze"]
  E --> F["06 · Silver · nến, snapshot và dimension"]
  F --> G{"07 · Đủ bằng chứng?"}
  G -->|Thiếu| H["Khoanh vùng và khôi phục"]
  G -.->|Đề xuất| I["Gold → báo cáo có độ phủ"]
  H --> F
  I --> J["08 · Đo chi phí và độ trễ trước khi mở rộng"]
```

## Chương

| Chương | Quyết định cần đưa ra |
| --- | --- |
| [01 · Domain](01_Domain/README.md) | Token nào đại diện cho chain hoặc protocol nào? |
| [02 · Business question và insight](02_Business_Questions_And_Insights/README.md) | Tách biến động thật khỏi thay đổi phạm vi đo như thế nào? |
| [03 · Grain và metric](03_Grain_And_Metrics/README.md) | Ghép hai sàn và tính tỷ trọng mua chủ động ra sao? Có SQL mẫu. |
| [04 · Tech stack](04_Tech_Stack/README.md) | Phần nào cần PostgreSQL, phần nào đọc file là đủ? |
| [05 · System architecture](05_System_Architecture/README.md) | Tại sao có thể thấy file mới khi watermark còn cũ? |
| [06 · Ingestion và modeling](06_Ingestion_And_Modeling/README.md) | Lần theo BTC từ API đến view và thiết kế bảng phân tích. |
| [07 · Chất lượng và phục hồi](07_Quality_And_Recovery/README.md) | Đọc báo cáo 50 mã, phân loại lỗi và kiểm tra replay. |
| [08 · Khi nào thay đổi](08_When_To_Change/README.md) | Khi nào cần orchestration, bảng giao dịch, streaming hay ML? |
| [09 · Ca vận hành](09_Operations/README.md) | Kiểm một kỳ UTC từ Raw tới Silver, tìm giờ trùng hoặc thiếu và chọn mã có phí đủ hai kỳ. |

## Đọc đúng mức độ hoàn thiện

- **Đã triển khai** — [Ingestion](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/ingestion/batch_runner.py) lưu Raw và [Bronze Parquet](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/src/common/lake_writer.py). [PostgreSQL](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/sql/state) giữ tiến độ. dbt trên DuckDB có [4 view Bronze](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/bronze), [4 bảng staging incremental và 2 dimension](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/silver) cùng [snapshot SCD2](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/snapshots/snap_dim_asset.sql) cho danh mục.
- **Kết quả đã ghi nhận** — [Nghiệm thu 05/12/2026](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/reports/phase-1a-acceptance-2026-12-05.md) đo độ phủ và replay. [Nhật ký 12/12](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/HISTORY.md) ghi lần nạp bù. [Benchmark 13/12](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/ingestion_design.md) đo năm mã trong môi trường riêng. Các số liệu thuộc ba phạm vi khác nhau.
- **Kế hoạch** — [9 file SQL Gold](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec/dbt/models/gold) còn trống ở mốc này. Xem [thiết kế Gold](https://github.com/PhucTruong11/crypto-quantamental-pipeline/blob/b23dc7354b993ba850e974d13e18259f7416b8ec/docs/dbt/gold-plan.md) cho các bước sau Silver. PostgreSQL Serving, dashboard, cảnh báo streaming và ML là hướng mở rộng. Chưa có bằng chứng về hiệu năng dự báo.

## Đọc theo sự cố

- **Có snapshot nhưng không tính được phí** → [chương 02](02_Business_Questions_And_Insights/README.md) → [chương 07](07_Quality_And_Recovery/README.md).
- **Backfill đã ghi file mà Silver chưa thay đổi** → [chương 05](05_System_Architecture/README.md) → [chương 06](06_Ingestion_And_Modeling/README.md).
- **Đang cân nhắc Spark hay Airflow** → [chương 04](04_Tech_Stack/README.md) → [chương 08](08_When_To_Change/README.md).

[So sánh với LapLapTech](../05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) · [Thư viện DE](../README.md) · [Lộ trình](../DE_Hub/README.md)
