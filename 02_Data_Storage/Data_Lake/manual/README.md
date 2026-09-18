# Data Lake 🌊

> **Data Lake (Hồ dữ liệu)** là một hệ thống lưu trữ tập trung khổng lồ, cho phép bạn lưu trữ tất cả dữ liệu thô (raw data) ở bất kỳ định dạng nào (cấu trúc, bán cấu trúc, phi cấu trúc) và ở bất kỳ quy mô nào.

## Đặc điểm nổi bật
- **Schema-on-Read:** Bạn không cần định nghĩa bảng hay cột trước khi đổ dữ liệu vào. Cứ ném file (CSV, JSON, Hình ảnh, Video, Log) vào hồ. Khi nào cần đọc/phân tích thì mới áp dụng schema (cấu trúc).
- **Chi phí cực rẻ:** Vì lưu trữ dạng file thô trên các dịch vụ Object Storage (như Amazon S3, Google Cloud Storage, Azure Data Lake), chi phí rẻ hơn hàng chục lần so với Data Warehouse.
- **Tính linh hoạt cao:** Phù hợp cho Data Scientists dùng để train mô hình Machine Learning (vì họ cần dữ liệu nguyên bản, chưa bị chỉnh sửa).

## Vấn đề thường gặp (Data Swamp - Đầm lầy dữ liệu)
Nếu không có quy trình quản trị metadata (thẻ tag, mô tả, thư mục) rõ ràng, Data Lake sẽ nhanh chóng trở thành một bãi rác (Data Swamp), nơi chứa hàng triệu file nhưng không ai biết file nào chứa dữ liệu gì.

## Công nghệ tiêu biểu
- **Storage:** Amazon S3, Google Cloud Storage (GCS), Azure Blob Storage, Hadoop HDFS.
- **Format:** Parquet, ORC, Avro, JSON.
- **Compute (Query):** Amazon Athena, Presto, Trino (để viết SQL truy vấn trực tiếp lên các file Parquet/CSV).
