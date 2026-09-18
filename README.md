# 🚀 Data Engineer Journey (DE-Journey)

Chào mừng bạn đến với **DE-Journey** - Không gian lưu trữ toàn bộ lộ trình học tập, tài liệu lý thuyết, code thực hành và các dự án thực tế để chinh phục vị trí **Data Engineer (Kỹ sư Dữ liệu)**.

Repo này được cấu trúc theo từng mảng công nghệ, từ những khái niệm nền tảng nhất cho đến các hệ thống phân tán khổng lồ.

---

## 🗺️ Bản Đồ Không Gian Làm Việc (Workspace Structure)

```text
DE-Journey/
├── 01_Foundation/                      ← Nền tảng Kỹ thuật
│   ├── API_Networking/                 # Giao thức mạng & REST API
│   ├── DSA/                            # Cấu trúc dữ liệu & Giải thuật
│   ├── Git_Github/                     # Version Control
│   ├── Language_Python/                # Python (Core, Pandas, Numpy)
│   ├── Linux_CLI/                      # Hệ điều hành & Bash script
│   └── SQL/                            # PostgreSQL & Query tối ưu
│
├── 02_Data_Storage/                    ← Các Mô hình Lưu trữ
│   ├── Data_Formats/                   # Parquet, Avro, ORC
│   ├── Data_Lake/                      # Hồ dữ liệu (S3, GCS)
│   ├── Data_Lakehouse/                 # Delta Lake, Apache Iceberg
│   └── Data_Warehouse/                 # Kho dữ liệu (BigQuery, Snowflake)
│
├── 03_Orchestration_And_Deployment/    ← Vận hành & Điều phối
│   ├── Airflow/                        # Nền tảng điều phối chuẩn ngành
│   ├── CI_CD/                          # Tích hợp & Triển khai liên tục
│   ├── Dagster/                        # Next-gen Data-Aware Orchestrator
│   ├── Docker/                         # Containerization
│   ├── GitHub_Actions/                 # Tự động hóa CI/CD cơ bản
│   └── Prefect/                        # Next-gen Python Orchestrator
│
├── 04_Data_Processing/                 ← Xử lý Dữ liệu Lớn
│   ├── Apache_Spark/                   # Tính toán phân tán (Big Data)
│   └── Data_Pipeline/                  # Kiến trúc ETL vs ELT
│
├── 05_System_Design_And_Ops/           ← Tư duy hệ thống & Quản trị
│   └── Product_Ops_And_System_Design/  # Thiết kế hệ thống & Vận hành
│
├── DE_Hub/                             ← Trạm điều khiển trung tâm (Roadmap)
│   ├── roadmap/                        # Lộ trình học chi tiết (giáo trình)
│   └── ...
│
├── notes/                              ← Ghi chú cá nhân
└── README.md                           ← Bản đồ dẫn đường (Master README)
```

Dưới đây là các mảnh ghép kiến thức bạn sẽ phải chinh phục. Hãy đi theo thứ tự từ trên xuống dưới:

### 1. Nền Tảng Kỹ Thuật (Foundation)
- 🐍 **`01_Foundation/Language_Python/`**: Trái tim của Data Engineering. Học cú pháp Python chuẩn và tập trung mạnh vào `pandas`, `numpy` để thao tác dữ liệu siêu tốc.
- 🗄️ **`01_Foundation/SQL/`**: Ngôn ngữ giao tiếp với Database. Bao gồm từ cơ bản, hàm cửa sổ (Window Functions) cho đến kiến trúc & tối ưu hóa PostgreSQL.
- 🐧 **`01_Foundation/Linux_CLI/`**: Làm chủ hệ điều hành máy chủ và các dòng lệnh Bash.
- 🐙 **`01_Foundation/Git_Github/`**: Quản lý phiên bản code và làm việc nhóm.
- 🌐 **`01_Foundation/API_Networking/`**: Hiểu cách dữ liệu truyền tải qua Internet (REST API, TCP/IP, DNS).
- 🧩 **`01_Foundation/DSA/`**: Cấu trúc dữ liệu và giải thuật cơ bản (Tư duy lập trình).

### 2. Các Mô Hình Lưu Trữ Dữ Liệu (Data Storage)
Đây là nơi lưu trữ hàng Terabytes dữ liệu của doanh nghiệp:
- 💽 **`02_Data_Storage/Data_Warehouse/`**: (Kho Dữ Liệu) Có cấu trúc, siêu nhanh, dùng để làm báo cáo BI (Ví dụ: BigQuery, Snowflake, Redshift).
- 🌊 **`02_Data_Storage/Data_Lake/`**: (Hồ Dữ Liệu) Rẻ tiền, lưu mọi định dạng file (CSV, JSON, Audio), Schema-on-Read. (Ví dụ: S3, GCS).
- 🏠 **`02_Data_Storage/Data_Lakehouse/`**: Sự kết hợp hoàn hảo giữa Warehouse (tính vẹn toàn ACID, tốc độ) và Data Lake (lưu trữ cực rẻ, linh hoạt). (Ví dụ: Iceberg, Delta Lake).
- 📄 **`02_Data_Storage/Data_Formats/`**: Các định dạng file tối ưu cho Big Data (Parquet, ORC, Avro).

### 3. Vận Hành & Điều Phối (Operations & Orchestration)
Làm sao để các đoạn script tự động chạy vào lúc 12h đêm một cách trơn tru?
- ⚙️ **`03_Orchestration_And_Deployment/GitHub_Actions/`**: CI/CD tự động hóa cơ bản và các job nhỏ.
- 💧 **`03_Orchestration_And_Deployment/Prefect/`**: Next-gen Orchestrator, biến code Python thường thành Pipeline chỉ bằng vài `@decorator`.
- 🐙 **`03_Orchestration_And_Deployment/Dagster/`**: Next-gen Orchestrator, kiến trúc Data-Aware (nhận thức dữ liệu) cực xịn.
- 🌪️ **`03_Orchestration_And_Deployment/Airflow/`**: (Trùm cuối) Nền tảng điều phối khổng lồ, tiêu chuẩn của ngành DE.
- 🐳 **`03_Orchestration_And_Deployment/Docker/`**: Đóng gói môi trường chạy code (Containerization).
- 🚀 **`03_Orchestration_And_Deployment/CI_CD/`**: Khái niệm về Tích hợp liên tục và Triển khai liên tục trên quy mô lớn.

### 4. Xử Lý Dữ Liệu Lớn (Big Data Processing)
- ✨ **`04_Data_Processing/Apache_Spark/`**: Framework tính toán phân tán. Dùng để xử lý hàng trăm GB đến vài TB dữ liệu bằng cụm máy chủ khổng lồ.
- 🔄 **`04_Data_Processing/Data_Pipeline/`**: Kiến thức tổng quan về luồng dữ liệu (ETL vs ELT).

### 5. Tư Duy Hệ Thống & Quản Trị
- 🧠 **`05_System_Design_And_Ops/Product_Ops_And_System_Design/`**: Chuyển mình từ thợ gõ code sang Product Operation Engineer (Kỹ sư điều phối hệ thống).
- 📚 **`DE_Hub/`**: Kho lưu trữ các tài liệu tổng quan, lộ trình roadmap chi tiết và các tips thực chiến.
- 📝 **`notes/`**: Ghi chú cá nhân (nhật ký học tập, mẹo vặt).

---

## 🎯 Cách Bắt Đầu
1. Đọc bài viết so sánh **[So Sánh DWH vs Data Lake vs Lakehouse](DE_Hub/data_storage_comparison.md)** để hiểu bức tranh lưu trữ tổng quan.
2. Nếu bạn chưa quen Python, hãy vào **`Language_Python/Base_Python/`** và cày nát `pandas` + `numpy`.
3. Nếu bạn muốn vọc vạch tự động hóa ngay, hãy vào **`GitHub_Actions/`** trước khi đụng tới con quái vật `Airflow`.

> 💡 **Khẩu quyết học tập:** Luôn đi từ cái Đơn giản (Ví dụ: Chạy script Python bằng Cronjob/GitHub Actions) rồi mới giải quyết vấn đề bằng công cụ khổng lồ (Spark/Airflow). Đừng dùng dao mổ trâu để giết gà!
