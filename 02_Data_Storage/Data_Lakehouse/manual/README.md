# Data Lakehouse 🏠

> **Data Lakehouse** là một kiến trúc quản lý dữ liệu hiện đại, kết hợp những ưu điểm tốt nhất của **Data Warehouse** (dữ liệu có cấu trúc, hiệu năng cao, ACID transaction) và **Data Lake** (chi phí rẻ, lưu trữ mọi loại dữ liệu, linh hoạt).

## Tại sao lại sinh ra Lakehouse?
Trước đây, các công ty thường phải duy trì cả 2 hệ thống:
1. Một Data Lake để lưu dữ liệu thô, rẻ tiền (cho Data Scientists).
2. Một Data Warehouse để lưu dữ liệu đã làm sạch, đắt tiền (cho BI Analysts).

Điều này dẫn đến:
- **Tốn kém:** Phải duy trì 2 hệ thống, và tốn tiền chạy ETL copy dữ liệu từ Lake sang Warehouse.
- **Dữ liệu bị trùng lặp & trễ:** Dữ liệu ở Warehouse luôn cũ hơn ở Lake.

Lakehouse giải quyết vấn đề này bằng cách: **"Mang sức mạnh của Warehouse đặt trực tiếp lên trên Data Lake".**

## Các tính năng "Ăn tiền" của Lakehouse
- **ACID Transactions:** Có thể `UPDATE`, `DELETE`, `INSERT` trực tiếp trên các file Parquet nằm trên S3/GCS. (Trước đây trên Data Lake, nếu muốn sửa 1 dòng trong file Parquet 1GB, bạn phải đọc lên, sửa, và ghi đè lại toàn bộ file 1GB).
- **Time Travel (Du hành thời gian):** Có thể truy vấn dữ liệu của bảng ở một thời điểm trong quá khứ (ví dụ: `SELECT * FROM users TIMESTAMP AS OF '2026-01-01'`).
- **Schema Evolution:** Hỗ trợ tự động cập nhật cấu trúc bảng (thêm cột) một cách an toàn mà không làm hỏng dữ liệu cũ.
- **Chỉ cần 1 bản copy duy nhất:** Cả Data Analyst (dùng SQL) và Data Scientist (dùng Python/Spark) đều truy cập chung vào một nguồn dữ liệu duy nhất.

## Công nghệ tiêu biểu (Các định dạng bảng mở - Open Table Formats)
- **Apache Iceberg:** Được Netflix tạo ra, hiện tại được hỗ trợ rộng rãi nhất bởi hầu hết các công cụ (Snowflake, BigQuery, AWS Athena...).
- **Delta Lake:** Được Databricks tạo ra, tối ưu cực tốt với Apache Spark.
- **Apache Hudi:** Được Uber tạo ra, chuyên dùng cho các luồng dữ liệu Streaming/CDC có tần suất cập nhật (Update/Upsert) liên tục.
