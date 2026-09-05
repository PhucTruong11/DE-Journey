# 🚀 DataEngineer Hub — Từ Zero đến Hero 🎓

> **DataEngineer Hub** là không gian lưu trữ lộ trình học tập, tài liệu chi tiết, các bài tập thực hành, notebooks thí nghiệm và các dự án (projects) thực tế trên con đường chinh phục vị trí **Data Engineer**.

---

## ⚡ Các Công Nghệ Chủ Chốt

<p align="left">
  <img src="https://img.shields.io/badge/Python-3.10%2B-blue?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/SQL-Advanced-orange?style=for-the-badge&logo=postgresql&logoColor=white" alt="SQL" />
  <img src="https://img.shields.io/badge/Docker-Container-blue?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Apache%20Spark-3.x-red?style=for-the-badge&logo=apachespark&logoColor=white" alt="Apache Spark" />
  <img src="https://img.shields.io/badge/Apache%20Airflow-2.x-017A9B?style=for-the-badge&logo=apacheairflow&logoColor=white" alt="Apache Airflow" />
  <img src="https://img.shields.io/badge/Apache%20Kafka-Streaming-black?style=for-the-badge&logo=apachekafka&logoColor=white" alt="Apache Kafka" />
  <img src="https://img.shields.io/badge/Lakehouse-Delta%20%7C%20Iceberg-008080?style=for-the-badge&logo=databricks&logoColor=white" alt="Lakehouse" />
  <img src="https://img.shields.io/badge/Cloud-AWS%20%7C%20GCP-orange?style=for-the-badge&logo=amazonwebservices&logoColor=white" alt="Cloud" />
  <img src="https://img.shields.io/badge/Kubernetes-Orchestration-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white" alt="Kubernetes" />
</p>

---

## 🗺️ Tóm Tắt Lộ Trình 4 Giai Đoạn

Lộ trình học tập được chia thành 4 cấp độ bài bản, bám sát thực tế nhu cầu tuyển dụng:

| Giai Đoạn | Thời Gian | Kiến Thức Trọng Tâm | Mục Tiêu Đầu Ra |
| :--- | :--- | :--- | :--- |
| **[Level 1 — Beginner](roadmap/level-1-beginner/)** | 3–4 tháng | Python cơ bản & nâng cao, SQL Queries, PostgreSQL (RDBMS), Linux & Command Line, Git & GitHub, API & Data Formats (JSON, Parquet), **Data Structures & Algorithms** cơ bản, **Networking Fundamentals** (TCP/IP, DNS, Load Balancing). | Xây dựng script Python thu thập dữ liệu tự động, viết query SQL nâng cao, làm quen với hệ điều hành Linux, hiểu rõ **Data Engineering Lifecycle** 4 giai đoạn. |
| **[Level 2 — Intermediate](roadmap/level-2-intermediate/)** | 4–6 tháng | Data Modeling (Star/Snowflake), **Data Mart**, Data Warehouse (BigQuery, Redshift, Snowflake), Apache Airflow + **Luigi**, Modern ELT với **dbt** & **Airbyte**, Docker & Cloud Computing (AWS/GCP), **Serverless Options**, **BI Tools** (Power BI, Tableau, Looker), **Testing đầy đủ** (Unit, Integration, E2E, Load, Smoke). | Thiết kế Data Warehouse schema, xây dựng batch pipeline tự động hóa quy trình ETL/ELT hoàn chỉnh, container hóa ứng dụng, xây dựng dashboard BI. |
| **[Level 3 — Advanced](roadmap/level-3-advanced/)** | 6–9 tháng | Big Data Processing với **Apache Spark (PySpark)**, **Distributed Systems Basics**, Real-time Stream Processing với **Apache Kafka**, **Messaging Systems** (RabbitMQ, AWS SQS/SNS), **Reverse ETL** (Census, Hightouch), Data Lakehouse (Delta Lake & Iceberg), Terraform + **OpenTofu** (IaC), Kubernetes, CI/CD + **ArgoCD**. | Xử lý Big Data song song, thiết kế streaming pipeline thời gian thực, hiểu toàn bộ Messaging ecosystem, đưa dữ liệu trở lại operational tools (Reverse ETL), quản lý hạ tầng bằng code (IaC). |
| **[Level 4 — Expert](roadmap/level-4-expert/)** | 6-12+ tháng | System Design cho Data Systems chuyên nghiệp, **Data Fabric & Metadata-first Architecture**, MLOps & GenAI/LLMOps Pipelines (Vector DB, RAG), Performance Engineering (Spark Tuning), Observability, Cloud FinOps, Security (**Authentication vs Authorization**, **Data Obfuscation**, **EU AI Act**, **ECPA**) & Leadership. | Thiết kế kiến trúc Data Platform end-to-end có khả năng scale hàng triệu record, tối ưu hiệu năng và chi phí cloud, đảm bảo compliance (GDPR/ECPA/EU AI Act), dẫn dắt đội ngũ. |

---

## 🏛️ Kiến Thức Cốt Lõi: So Sánh DWH vs. Data Lake vs. Lakehouse

Trong kiến trúc dữ liệu hiện đại, việc hiểu và phân biệt 3 mô hình lưu trữ này là tối quan trọng đối với mọi Data Engineer:

| Tiêu Chí | Data Warehouse (DWH) 🗄️ | Data Lake 🌊 | Data Lakehouse 🏠 |
| :--- | :--- | :--- | :--- |
| **Đặc Trưng** | Lưu trữ dữ liệu có cấu trúc (Structured), đã qua xử lý và thiết kế schema chặt chẽ. | Lưu trữ mọi loại dữ liệu (Raw, Structured, Semi-structured, Unstructured) ở dạng thô. | Kết hợp tính tin cậy, transaction (ACID) của DWH và khả năng lưu trữ giá rẻ, linh hoạt của Data Lake. |
| **Công Nghệ** | Google BigQuery, Snowflake, Amazon Redshift, PostgreSQL. | AWS S3, Google Cloud Storage (GCS), Azure Blob Storage, HDFS. | Delta Lake, Apache Iceberg, Apache Hudi (chạy trên Object Storage). |
| **Ưu Điểm** | Truy vấn cực nhanh, hỗ trợ ACID transaction, bảo mật phân quyền tốt, tối ưu cho BI/Report. | Chi phí lưu trữ cực rẻ, khả năng lưu trữ không giới hạn, lưu trữ được hình ảnh, video, log thô. | ACID transaction trên Object Store, Time Travel (truy cập lịch sử dữ liệu), Schema Evolution, hỗ trợ cả BI và AI/ML. |
| **Nhược Điểm** | Chi phí lưu trữ cao, khó mở rộng cho dữ liệu phi cấu trúc, schema cứng nhắc (Schema-on-Write). | Không hỗ trợ transaction (ACID), chất lượng dữ liệu kém nếu không quản lý tốt (dễ thành Data Swamp), truy vấn chậm. | Phức tạp hơn trong việc thiết lập ban đầu, công nghệ đang phát triển nhanh. |
| **Use Cases** | Làm Business Intelligence (BI), Dashboard, SQL Analytics, Financial Reporting. | Lưu trữ dữ liệu thô, Machine Learning (hình ảnh/âm thanh), phân tích dữ liệu log dung lượng lớn. | Phân tích SQL hiệu năng cao, xây dựng luồng luân chuyển dữ liệu Medallion (Bronze/Silver/Gold), Machine Learning trực tiếp trên hồ dữ liệu. |

---

## 💡 Tư Duy Nghề Nghiệp Trong Kỷ Nguyên AI

Nếu bạn còn là sinh viên hoặc đang mới bắt đầu định hướng, với sự phát triển của AI hiện tại, không nên chỉ đi theo lối mòn truyền thống (chỉ làm Backend hay Frontend cơ bản). Hãy trang bị tư duy và kỹ năng để thích ứng:

1. **Tiếng Anh là điều kiện tiên quyết:** 
   - Có chứng chỉ thì rất tốt, nhưng quan trọng nhất là **tối thiểu phải giao tiếp và làm việc được bằng Tiếng Anh**.

2. **Tập trung vào nền tảng (Foundation):**
   - Học sâu về **Data Structure** (Cấu trúc dữ liệu).
   - **Application Architecture** (Kiến trúc ứng dụng).
   - **SDLC** (Software Development Life Cycle) & **Cloud**.
   - **CI/CD Automation** (Tự động hóa tích hợp và triển khai).

3. **Làm chủ AI Agentic Coding:**
   - Khi đã nắm chắc các nền tảng trên, hãy học cách sử dụng AI Agent để điều khiển chúng. AI sẽ đóng vai trò như các "worker" thực hiện công việc và task code, còn bạn là người kiểm soát (control) và định hướng.

4. **Sự dịch chuyển vai trò (Role Shift):**
   - Lúc này, bạn không còn thuần túy đóng vai trò "Dev" (thợ gõ code) nữa, mà sẽ tiến tới vai trò **Product Operation Engineer**.
   - Bạn là người hiểu sâu về sản phẩm, hiểu kiến trúc của sản phẩm đó và biết cách triển khai nó hoạt động trơn tru tới tận tay khách hàng (end-user).
   - Và đặc biệt, **phải làm được tất cả những điều trên bằng Tiếng Anh.**

---

## 📂 Cấu Trúc Thư Mục (Repository Structure)

Cấu trúc hiện tại của repository tập trung hoàn toàn vào lộ trình học tập, tài liệu lý thuyết chi tiết và các hướng dẫn đi kèm:

```text
DataEngineer_Hub/
├── 📘 roadmap/                        ← Lộ trình học tập & tài liệu lý thuyết chi tiết
│   ├── data_engineer_roadmap.md       ← [FILE CHÍNH] Roadmap tổng quan & mục lục
│   ├── AI_augmented_study_plan.md     ← Hướng dẫn học cùng AI (Prompt Engineering)
│   ├── projects_and_exercises.md      ← Danh sách 16 projects từ mini đến capstone
│   ├── tools_and_resources.md         ← Các công cụ, apps, websites cần thiết
│   ├── level-1-beginner/              ← Tài liệu chi tiết Level 1 (8 chủ đề)
│   ├── level-2-intermediate/          ← Tài liệu chi tiết Level 2 (7 chủ đề)
│   ├── level-3-advanced/              ← Tài liệu chi tiết Level 3 (6 chủ đề)
│   └── level-4-expert/                ← Tài liệu chi tiết Level 4 (7 chủ đề)
├── 💻 practice/                       ← Code thực hành theo chủ đề
│   ├── python/                        ← 10 bài Python (kiểu dữ liệu → thư viện)
│   ├── sql/                           ← 7 folders SQL (basics → nâng cao)
│   ├── postgresql/                    ← 4 bài PostgreSQL (kết nối → indexing)
│   ├── dsa/                           ← 8 folders DSA (mảng → đệ quy)
│   ├── linux_cli/                     ← 5 bài Linux/Bash scripting
│   ├── git/                           ← 4 bài Git (cơ bản → nâng cao)
│   ├── api_networking/                ← 3 bài API & HTTP
│   ├── data_formats/                  ← 2 bài Data Formats (CSV/JSON → Parquet)
│   └── data_warehouse/                ← 5 bài DWH (Star/Snowflake → Data Mart)
├── .cursorrules                       ← Quy tắc AI Agent cho việc học
└── README.md                          ← File này (hướng dẫn và mục lục tổng quan)
```

---

## 🚀 Hướng Dẫn Bắt Đầu Nhanh

Hãy bắt đầu hành trình học tập theo các bước dưới đây:

### Bước 1: Khám phá lộ trình tổng quan
Đọc kỹ file chính **[roadmap/data_engineer_roadmap.md](roadmap/data_engineer_roadmap.md)** để nắm rõ bức tranh toàn cảnh về Data Engineering và thời gian học tập dự kiến.

### Bước 2: Setup môi trường học tập
Xem danh sách công cụ cần cài đặt tại **[roadmap/tools_and_resources.md](roadmap/tools_and_resources.md)**. Cài đặt các IDE (VS Code/PyCharm), Docker, Git và các tài khoản cloud (free-tier) cần thiết.

### Bước 3: Lựa chọn bài tập và Project thực hành
Mở **[roadmap/projects_and_exercises.md](roadmap/projects_and_exercises.md)** để chọn dự án phù hợp với level hiện tại của bạn.

> [!TIP]
> Hãy luôn bắt đầu từ các mini-project ở **Level 1** để xây dựng nền tảng vững chắc trước khi nhảy vào các hệ thống phân tán phức tạp ở **Level 3 & 4**.

---

## 📈 Nhật Ký & Tiến Độ Học Tập

Bạn có thể tự theo dõi tiến độ của bản thân bằng cách đánh dấu vào bảng dưới đây:

- [ ] **Level 1: Nền tảng cơ bản** (Python, SQL, Linux, Git, API, Data Formats, **Data Structures & Algorithms**, **Networking Fundamentals**)
- [ ] **Level 2: Trung cấp** (Data Warehouse + **Data Mart**, Airflow + **Luigi**, dbt, Docker, Cloud basics + **Serverless**, **BI Tools**, **Testing đầy đủ**)
- [ ] **Level 3: Nâng cao** (Apache Spark, **Distributed Systems**, Apache Kafka + **Messaging Systems**, **Reverse ETL**, Delta Lake, Terraform + **OpenTofu**, Kubernetes + **ArgoCD**)
- [ ] **Level 4: Chuyên gia** (System Design, **Data Fabric**, **Metadata-first Architecture**, MLOps, Spark Tuning, Observability, FinOps, Security + **EU AI Act/ECPA**)

---

> [!IMPORTANT]
> **"Học đi đôi với hành"**. Sự khác biệt lớn nhất của một Data Engineer giỏi là số lượng pipeline thực tế họ đã xây dựng và vận hành. Chúc bạn học tập hiệu quả! 🚀🔥

