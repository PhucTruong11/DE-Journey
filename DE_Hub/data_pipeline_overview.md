# Tổng Quan Vòng Đời Data Pipeline (ETL & ELT)

Tài liệu này cung cấp một cái nhìn tổng quan ("chim bay") về cách một Data Pipeline ở cấp độ doanh nghiệp lớn hoạt động. Cho dù doanh nghiệp áp dụng mô hình **ETL** (Extract - Transform - Load) truyền thống hay **ELT** (Extract - Load - Transform) hiện đại, vòng đời dữ liệu thường được chia thành **6 giai đoạn chính** dưới đây.

---

## Sự khác biệt cốt lõi: ETL vs ELT
Trước khi đi vào các bước, hãy phân biệt ngắn gọn hai khái niệm này:
- **ETL (Truyền thống):** Dữ liệu được hút ra (Extract), biến đổi/làm sạch (Transform) ở một server trung gian, rồi mới đẩy (Load) vào Kho dữ liệu. (Phù hợp khi kho lưu trữ yếu, chi phí tính toán cao).
- **ELT (Hiện đại):** Dữ liệu thô được hút (Extract) và đẩy thẳng (Load) vào Kho dữ liệu (Data Warehouse/Data Lake). Quá trình biến đổi (Transform) diễn ra trực tiếp bên trong Kho nhờ sức mạnh tính toán khổng lồ của Cloud.

Dù là ETL hay ELT, chúng đều đi qua các bước cốt lõi sau:

---

## Bước 1: Data Generation (Nguồn sinh dữ liệu)
Đây là nơi dữ liệu bắt đầu. Dữ liệu thô lúc này chưa hề được sắp xếp và thường nằm rải rác ở khắp các hệ thống khác nhau của doanh nghiệp.

- **Mục đích:** Ghi nhận lại mọi giao dịch, tương tác, và trạng thái hệ thống.
- **Vấn đề con cần giải quyết:** 
  - Đảm bảo việc lưu trữ/tracking không làm chậm hệ thống chính (web/app).
  - API của bên thứ 3 thường có giới hạn (rate limit) nên cần tối ưu cách gọi.
  - Định dạng dữ liệu đa dạng (JSON, CSV, SQL records).
- **Công nghệ / Nguồn tiêu biểu:**
  - *Transactional Database (OLTP):* MySQL, PostgreSQL, SQL Server (chứa thông tin user, đơn hàng).
  - *SaaS / 3rd Party APIs:* Salesforce, Hubspot, Facebook Ads, Google Analytics, Stripe.
  - *Event/Log Tracking:* Sự kiện click chuột, vuốt màn hình (Ví dụ: ClickHouse, Mixpanel, Kafka producer, Segment).

---

## Bước 2: Data Ingestion (Hút & Tải dữ liệu - Extract & Load)
Nhiệm vụ của bước này là copy dữ liệu từ "Bước 1" mang về đổ vào kho chứa chung của công ty.

- **Mục đích:** Di chuyển dữ liệu một cách an toàn, tin cậy từ Source về Destination.
- **Vấn đề con cần giải quyết:** 
  - *Batch vs Streaming:* Hút theo lô (mỗi đêm 1 lần) hay hút liên tục theo thời gian thực?
  - *Incremental Load (Tải tăng dần):* Hôm nay hút thì làm sao biết dòng nào mới/vừa cập nhật để hút, dòng nào cũ để bỏ qua? (Tránh hút lại toàn bộ DB rất nặng).
  - *Schema Evolution:* Xử lý thế nào nếu kĩ sư phần mềm đổi tên cột hoặc xóa cột ở Database gốc?
  - *Data Contract:* Đảm bảo nguồn cấp đúng định dạng đã thỏa thuận.
- **Công nghệ tiêu biểu:**
  - *Managed Services (Kéo thả):* Fivetran, Airbyte, Stitch, AWS DMS.
  - *Custom Code:* Viết Python Script (kết hợp cronjob).
  - *Streaming:* Apache Kafka, RabbitMQ, AWS Kinesis, Pub/Sub.

---

## Bước 3: Data Storage (Kho lưu trữ dữ liệu tập trung)
Toàn bộ dữ liệu thô (rác, vàng, thau lẫn lộn) hút từ Bước 2 sẽ được tấp hết vào đây. Đây là "trái tim" lưu trữ của hệ thống Data.

- **Mục đích:** Lưu trữ tập trung (Single Source of Truth) an toàn, dễ mở rộng và hỗ trợ truy vấn siêu tốc độ.
- **Vấn đề con cần giải quyết:** 
  - Dữ liệu quá lớn (Petabytes) thì lưu ở đâu cho rẻ? (Storage cost).
  - Lưu trữ dưới định dạng nào để truy vấn nhanh? (Parquet, ORC, Delta, Iceberg).
  - Phân quyền bảo mật: Ai được quyền xem dữ liệu lương, ai không được xem?
- **Công nghệ tiêu biểu:**
  - *Data Warehouse (Cấu trúc nghiêm ngặt):* Google BigQuery, Snowflake, Amazon Redshift, Teradata.
  - *Data Lake (Lưu file thô, phi cấu trúc, rẻ):* Amazon S3, Google Cloud Storage, Hadoop HDFS.
  - *Data Lakehouse (Lai giữa 2 loại trên):* Databricks, Apache Iceberg, Hudi.

---

## Bước 4: Data Transformation & Modeling (Biến đổi & Mô hình hóa)
Đây là bước "luyện kim", nơi biến dữ liệu thô (RAW) thành dữ liệu có giá trị nghiệp vụ (GOLD).

- **Mục đích:** Làm sạch, chuẩn hóa và kết nối các bảng dữ liệu rời rạc lại với nhau để phục vụ cho các câu hỏi kinh doanh.
- **Vấn đề con cần giải quyết:** 
  - *Làm sạch (Clean):* Xóa dữ liệu rác, xử lý giá trị NULL, chuẩn hóa định dạng ngày tháng, tính toán tỷ giá.
  - *Mô hình hóa (Modeling):* Gom dữ liệu theo chuẩn Dimensional Modeling (Star schema), kiến trúc Medallion (Bronze -> Silver -> Gold), hoặc Data Vault.
  - *Chất lượng dữ liệu (Data Quality):* Viết test để đảm bảo doanh thu không bị âm, ID đơn hàng không bị trùng lặp.
- **Công nghệ tiêu biểu:**
  - *SQL-based (dành cho ELT):* **dbt (Data Build Tool)** - Công cụ tiêu chuẩn hiện tại.
  - *Big Data Compute:* Apache Spark (dùng PySpark/Scala), AWS Glue.
  - *Visual ETL:* Matillion, Coalesce, Talend, Alteryx.

---

## Bước 5: Data Serving & Analytics (Trình bày & Phân tích)
Dữ liệu "Vàng" (Gold) sau khi nhào nặn xong sẽ được phơi bày ra cho con người hoặc máy móc sử dụng.

- **Mục đích:** Giúp doanh nghiệp ra quyết định (Data-driven) hoặc vận hành sản phẩm thông minh.
- **Vấn đề con cần giải quyết:** 
  - Làm sao để Dashboard load nhanh (dưới 1 giây) khi có hàng triệu dòng?
  - Xây dựng BI semantics layer (Định nghĩa rõ thế nào là "Doanh thu" để tránh mỗi phòng ban tính một kiểu).
- **Công nghệ tiêu biểu:**
  - *BI & Dashboards:* Tableau, PowerBI, Apache Superset, Metabase, Looker.
  - *Data Apps:* Streamlit, Dash.
  - *Reverse ETL:* Hightouch, Census (Đẩy dữ liệu đã tính toán từ Data Warehouse ngược về lại các tool như Salesforce, Mailchimp để team Sale/Marketing thao tác).
  - *Machine Learning / AI:* Cung cấp feature cho các Data Scientist xây dựng model.

---

## Bước 6: Orchestration & Observability (Điều phối & Giám sát)
Dù bạn có 5 bước trên rất hoàn hảo, bạn cần một "Nhạc trưởng" để điều khiển toàn bộ dàn nhạc này. Đây là lớp bao trùm lên toàn bộ pipeline.

- **Mục đích:** Tự động hóa lịch trình chạy, quản lý sự phụ thuộc (cái nào chạy trước, cái nào chạy sau) và giám sát "sức khỏe" của toàn hệ thống.
- **Vấn đề con cần giải quyết:** 
  - Quản lý phụ thuộc (Dependency DAG): Bước 4 chỉ được chạy khi Bước 2 đã tải xong dữ liệu hôm nay.
  - Xử lý lỗi (Fault tolerance): Nếu API nguồn bị đứt mạng, pipeline có biết tự thử lại (retry) không?
  - Báo động (Alerting): Gửi tin nhắn qua Slack/Email ngay lập tức nếu dữ liệu hôm nay bị rớt.
  - Giám sát (Observability): Làm sao biết được data bị chậm trễ ở khâu nào?
- **Công nghệ tiêu biểu:**
  - *Orchestration:* **Apache Airflow** (Phổ biến nhất), Prefect, Dagster, Mage.
  - *Đơn giản / Nhỏ lẻ:* GitHub Actions, Cronjob, AWS Step Functions.
  - *Observability:* Monte Carlo, Datafold, dbt tests.
