# So Sánh 3 Mô Hình Lưu Trữ: Data Warehouse vs Data Lake vs Data Lakehouse

Trong kiến trúc hệ thống dữ liệu hiện đại, việc phân biệt và chọn đúng mô hình lưu trữ là bài toán quan trọng nhất của Data Architect/Data Engineer. 

Dưới đây là bảng so sánh trực quan để giúp bạn nắm bắt bản chất của 3 mô hình này.

## 1. Bảng So Sánh Tổng Quan

| Tiêu Chí | Data Warehouse (Kho Dữ Liệu) 🗄️ | Data Lake (Hồ Dữ Liệu) 🌊 | Data Lakehouse (Nhà Hồ) 🏠 |
| :--- | :--- | :--- | :--- |
| **Bản chất** | Một cơ sở dữ liệu khổng lồ, chuyên biệt cho phân tích. | Một hệ thống lưu trữ file thô khổng lồ (Object Storage). | Gắn các tính năng của Warehouse lên trên nền tảng Data Lake. |
| **Loại dữ liệu (Data Type)** | Có cấu trúc (Structured). Schema phải định nghĩa rõ ràng. | Mọi định dạng: Có cấu trúc, Bán cấu trúc (JSON, XML), Phi cấu trúc (Log, Ảnh, Audio). | Mọi định dạng (kế thừa từ Data Lake). |
| **Cơ chế Schema** | **Schema-on-Write:** Dữ liệu phải khớp cấu trúc bảng TRƯỚC KHI được ghi vào. | **Schema-on-Read:** Cứ ghi file thô vào. Lúc nào lấy ra phân tích mới ép cấu trúc. | **Schema-on-Read + Schema Evolution:** Hỗ trợ ép cấu trúc linh hoạt và tự động cập nhật schema. |
| **Tính toàn vẹn (ACID)** | Hỗ trợ tuyệt đối (Insert, Update, Delete dễ dàng và an toàn). | KHÔNG hỗ trợ (Sửa 1 dòng phải ghi đè lại cả file cực kỳ nặng). | Hỗ trợ tuyệt đối (Nhờ các format như Iceberg, Delta Lake). |
| **Chi phí lưu trữ** | 💸 Đắt (Vì dùng ổ cứng chuyên dụng tính toán cao). | 💰 Rất rẻ (Vì lưu bằng Amazon S3 / GCS). | 💰 Rất rẻ (Lưu bằng S3/GCS nhưng quản lý bằng metadata thông minh). |
| **Hiệu năng truy vấn SQL** | 🚀 Rất nhanh (Tối ưu cho BI/Dashboard). | 🐢 Chậm (Phải quét toàn bộ file). | 🚄 Rất nhanh (Bằng hoặc tiệm cận Warehouse). |
| **Người dùng chính** | Data Analyst, Business User. | Data Scientist, Data Engineer. | Tất cả: Data Analyst, Scientist, Engineer. |
| **Công nghệ tiêu biểu** | Snowflake, BigQuery, Redshift. | Amazon S3, Hadoop HDFS, GCS. | Delta Lake, Apache Iceberg, Apache Hudi. |

## 2. Khi Nào Dùng Cái Nào?

### Chọn Data Warehouse khi:
- Công ty của bạn tập trung vào Business Intelligence (Tạo báo cáo, Dashboard cho sếp xem).
- Dữ liệu hoàn toàn là dữ liệu có cấu trúc (từ Database bán hàng, CRM, ERP).
- Cần tốc độ truy vấn tính bằng giây/mili-giây.
- Không bận tâm nhiều về chi phí lưu trữ (hoặc lượng dữ liệu không quá khổng lồ cỡ Petabytes).

### Chọn Data Lake khi:
- Bạn là một công ty AI/Machine Learning, cần lưu trữ hàng triệu ảnh, âm thanh, video để train model.
- Bạn muốn thu thập tất cả dữ liệu hệ thống (Logs, Events) nhưng chưa biết dùng để làm gì, cứ lưu trữ lại cho rẻ đã (Data Archiving).

### Chọn Data Lakehouse khi:
- Công ty có quy mô dữ liệu khổng lồ (Vài chục Terabytes đến Petabytes).
- Có cả 2 team: BI (cần SQL) và Data Science (cần Machine Learning, Python).
- Muốn tối ưu chi phí (không muốn trả tiền lưu trữ đắt đỏ cho Snowflake/BigQuery) nhưng vẫn muốn có tính năng UPDATE/DELETE dữ liệu như Database truyền thống.
