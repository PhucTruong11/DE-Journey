# DuckDB và Parquet · từ một file tới một bản phát hành

Một analyst cần tính lại net sales ngày 20 trên laptop. Python đã lưu nhiều lần nhận của cùng một lô. Đọc toàn bộ thư mục có thể cộng cả lần retry, file tạm hoặc dữ liệu của release trước. Câu hỏi đầu tiên là **file nào được phép tham gia truy vấn này**.

## Kiến trúc một máy

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Python đọc từng trang"] --> B["File riêng cho từng lần nhận"]
  B --> C["Manifest đầu vào đã chốt"]
  C --> D["DuckDB đọc Parquet và chạy SQL"]
  D --> E["Candidate tách theo release"]
  E --> F{"Đủ khóa và khớp tổng?"}
  F -->|Đạt| G["Đổi con trỏ active"]
  F -->|Lỗi| H["Giữ release trước"]
```

Parquet mô tả cột, kiểu và nhóm hàng. DuckDB thực thi truy vấn trong tiến trình ứng dụng. Manifest và quy trình công bố do ứng dụng thiết kế. Ví dụ này chọn một writer và các file bất biến. Không dùng thao tác đổi tên từng file làm giao dịch chung cho cả thư mục.

## Đọc hẹp, kiểm tra rộng đúng chỗ

Ví dụ SQL DuckDB giả định manifest chọn đúng hai file **line đã chuẩn hóa và duy nhất**, mỗi dòng có ngày đơn kiểu DATE và số tiền nguyên VND. Đây là tổng hàng trước hoàn.

```sql
SELECT order_day, channel, COUNT(*) AS lines, SUM(amount_vnd) AS gross
FROM read_parquet(['r12/web.parquet', 'r12/app.parquet'])
WHERE order_day >= DATE '2026-11-20'
  AND order_day < DATE '2026-11-22'
GROUP BY order_day, channel
ORDER BY order_day, channel
```

Kỳ vọng web ngày 20 có 2 line, gross 150.000. App ngày 21 có 1 line, gross 80.000. Chỉ yêu cầu các cột cần dùng để giảm đọc. Predicate có thể bỏ qua nhóm hàng nếu thống kê cho phép. So kế hoạch và số byte thực tế khi đổi cách sắp file. LIMIT trên kết quả tổng hợp không giới hạn lượng dữ liệu phải đọc.

## Từ truy vấn sang serving

- Chốt danh sách file, schema version, kích thước, checksum, tổng kiểm soát và mốc as-of cho release. Không ghép tên file từ dữ liệu người dùng chưa kiểm tra.
- Kiểm tra key và coverage trước khi JOIN. Lưu candidate vào đường dẫn mới và xác minh đọc lại được. Với filesystem hỗ trợ thay thế nguyên tử, đổi một con trỏ trên cùng volume sau khi ghi bền. Reader đọc con trỏ một lần cho cả báo cáo.
- Crash trước khi đổi con trỏ để lại candidate chưa công bố. Crash sau khi đổi nhưng trước khi ghi ledger cần đối chiếu release đang active trước khi retry. Giữ file cũ tới khi hết thời gian đọc và rollback.
- Khi cần nhiều tiến trình ghi chung, đánh giá [PostgreSQL](../../../01_Foundation/02_SQL/manual/05_postgresql_architecture.md) hoặc [Iceberg](../../05_Iceberg/manual/README.md) theo kiểu ghi. Đo peak memory, dung lượng tạm, tốc độ quét và độ trễ p95 trước khi đổi engine.

Đối chiếu 14/12/2026 với [DuckDB đọc và ghi Parquet](https://duckdb.org/docs/data/parquet) và [mô hình concurrency](https://duckdb.org/docs/stable/connect/concurrency). Quy trình release là thiết kế minh họa.
