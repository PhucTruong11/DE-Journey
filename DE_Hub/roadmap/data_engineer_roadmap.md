# 🚀 Data Engineer Roadmap — From Basic to Expert

> Lộ trình học Data Engineering chi tiết, có hệ thống từ cơ bản đến chuyên gia.

---

## 📋 Mục lục

1. [Tổng quan về Data Engineering](#1-tổng-quan)
2. [Level 1 — Nền tảng (Beginner)](#2-level-1--nền-tảng-beginner)
3. [Level 2 — Trung cấp (Intermediate)](#3-level-2--trung-cấp-intermediate)
4. [Level 3 — Nâng cao (Advanced)](#4-level-3--nâng-cao-advanced)
5. [Level 4 — Chuyên gia (Expert)](#5-level-4--chuyên-gia-expert)
6. [Công cụ & Công nghệ tổng hợp](#6-công-cụ--công-nghệ-tổng-hợp)
7. [Lộ trình thời gian gợi ý](#7-lộ-trình-thời-gian-gợi-ý)
8. [Tài nguyên học tập](#8-tài-nguyên-học-tập)
9. [Lời khuyên](#9-lời-khuyên)

### 📎 Files bổ sung
- 🛠️ [**Projects & Bài tập ôn luyện**](projects_and_exercises.md) — 16 projects từ mini → capstone + bài tập theo chủ đề
- 🧰 [**Tools, Apps & Websites**](tools_and_resources.md) — Tất cả công cụ, phần mềm, website cần dùng để học

---

## 1. Tổng quan

**Data Engineer** là người thiết kế, xây dựng và vận hành các hệ thống hạ tầng dữ liệu — đảm bảo dữ liệu được thu thập, lưu trữ, xử lý và phân phối một cách đáng tin cậy, hiệu quả và có khả năng mở rộng.

### Data Engineer vs. Data Scientist

| Tiêu chí | Data Engineer 🔧 | Data Scientist 🔬 |
|---|---|---|
| **Trọng tâm** | Hạ tầng & pipeline dữ liệu | Phân tích & mô hình hóa dữ liệu |
| **Câu hỏi** | "Dữ liệu đến từ đâu? Lưu ở đâu? Di chuyển như thế nào?" | "Dữ liệu nói lên điều gì? Dự đoán gì được?" |
| **Kỹ năng chính** | Python, SQL, Spark, Kafka, Cloud, Docker | Python, ML frameworks, Statistics, R |
| **Output** | Data pipelines, Data Warehouse, Data Platform | Models, Insights, Visualizations |
| **Phụ thuộc** | DE xây hạ tầng → DS dùng để phân tích | DS phụ thuộc vào DE để có dữ liệu sạch |

### Data Engineer làm gì?

| Công việc | Mô tả |
|---|---|
| Xây dựng Data Pipeline | Thu thập, chuyển đổi, nạp dữ liệu (ETL/ELT) |
| Quản lý Data Warehouse / Data Lake | Thiết kế schema, tối ưu truy vấn |
| Đảm bảo Data Quality | Kiểm tra tính chính xác, đầy đủ, nhất quán |
| Tối ưu hiệu năng | Tuning query, partitioning, caching |
| Vận hành & giám sát | Monitoring, alerting, logging pipeline |
| Phục vụ dữ liệu (Data Serving) | Cung cấp dữ liệu cho BI, ML, API downstream |

### 🔄 Data Engineering Lifecycle

Đây là **framework tư duy cốt lõi** mà mọi Data Engineer cần nắm trước khi học bất kỳ công cụ nào. Toàn bộ lộ trình bên dưới đều xoay quanh 4 giai đoạn này:

```
┌─────────────────────────────────────────────────────────────┐
│                  DATA ENGINEERING LIFECYCLE                  │
├──────────────┬──────────────┬──────────────┬────────────────┤
│  1. DATA     │  2. DATA     │  3. DATA     │  4. DATA       │
│  GENERATION  │  STORAGE     │  INGESTION   │  SERVING       │
│              │              │              │                │
│ • Databases  │ • RDBMS      │ • Batch      │ • BI / Report  │
│ • APIs       │ • NoSQL      │ • Streaming  │ • ML Models    │
│ • Logs       │ • Data Lake  │ • Hybrid     │ • APIs         │
│ • Mobile     │ • Data WH    │ • ETL/ELT    │ • Reverse ETL  │
│ • IoT        │ • Lakehouse  │ • Pipelines  │ • Analytics    │
└──────────────┴──────────────┴──────────────┴────────────────┘
                 ↑ Underpinned by: Security, Data Quality, Governance, Orchestration ↑
```

**Gợi ý cách chọn công nghệ**: Mỗi khi gặp một công cụ mới, hãy tự hỏi nó phục vụ giai đoạn nào trong Lifecycle trên.

---

## 2. Level 1 — Nền tảng (Beginner)

> ⏱ Thời gian gợi ý: **3–4 tháng**

### 2.1 Ngôn ngữ lập trình

#### Python (Bắt buộc) → 📄 [Chi tiết](level-1-beginner/01_python/README.md)
- Cú pháp cơ bản, kiểu dữ liệu, vòng lặp, hàm
- OOP cơ bản (class, inheritance)
- Xử lý file (CSV, JSON, XML)
- Thư viện: `pandas`, `numpy`, `requests`
- Virtual environment (`venv`, `conda`)
- Package manager (`pip`)
- (Tùy chọn) Java, Scala, Go — hữu ích khi làm việc với Spark/Kafka ecosystem

#### 🧠 Data Structures & Algorithms (Cơ bản) → 📄 [Chi tiết](level-1-beginner/08_dsa/README.md)

> **Lý do**: DE xử lý dữ liệu lớn — hiểu cấu trúc dữ liệu giúp viết code hiệu quả hơn, tối ưu pipeline tốt hơn.

- **Cấu trúc dữ liệu**: Array, List, Hash Map/Dict, Set, Queue, Stack
- **Độ phức tạp**: Big O notation cơ bản (O(n), O(log n), O(1))
- **Sắp xếp**: Sorting algorithms (hiểu khái niệm, không cần thuộc lòng)
- **Tìm kiếm**: Binary search, BFS/DFS (cơ bản)
- **Ứng dụng thực tế**: Join algorithms trong SQL/Spark, hash join vs sort-merge join

#### SQL (Bắt buộc) → 📄 [Chi tiết](level-1-beginner/02_sql/README.md)
- SELECT, WHERE, JOIN (INNER, LEFT, RIGHT, FULL)
- GROUP BY, HAVING, ORDER BY
- Subquery, CTE (Common Table Expression)
- Window Functions (ROW_NUMBER, RANK, LAG, LEAD, SUM OVER)
- INSERT, UPDATE, DELETE
- CREATE TABLE, ALTER TABLE, INDEX

### 2.2 Cơ sở dữ liệu quan hệ (RDBMS) → 📄 [Chi tiết](level-1-beginner/03_rdbms_postgresql/README.md)

- Khái niệm: Table, Row, Column, Primary Key, Foreign Key
- Normalization (1NF, 2NF, 3NF, BCNF)
- ACID properties (Atomicity, Consistency, Isolation, Durability)
- Thực hành với **PostgreSQL** hoặc **MySQL**
- Cài đặt, tạo database, viết query
- Sử dụng tool: pgAdmin, DBeaver, DataGrip

### 2.3 Hệ điều hành & Command Line → 📄 [Chi tiết](level-1-beginner/04_linux_cli/README.md)

- **Linux cơ bản**: navigation, file management, permissions
- Lệnh thường dùng: `ls`, `cd`, `grep`, `awk`, `sed`, `cat`, `head`, `tail`
- Cron jobs (lập lịch tác vụ)
- SSH, SCP
- Bash scripting cơ bản

### 2.4 Version Control — Git → 📄 [Chi tiết](level-1-beginner/05_git/README.md)

- `git init`, `clone`, `add`, `commit`, `push`, `pull`
- Branching & Merging
- Pull Request workflow
- `.gitignore`
- Platform: **GitHub** hoặc **GitLab**

### 2.5 Kiến thức mạng & API cơ bản → 📄 [Chi tiết](level-1-beginner/06_api_networking/README.md)

- **HTTP/HTTPS**: request methods (GET, POST, PUT, DELETE), status codes
- **REST API** — cách gọi và xử lý response, pagination, rate limiting
- **Authentication cơ bản**: API Key, Bearer Token, OAuth2
- **gRPC** — hiểu khái niệm (dùng nhiều trong microservices)
- **Networking Fundamentals** (khái niệm đủ dùng):
  - Mô hình TCP/IP (4 lớp: Network, Internet, Transport, Application)
  - DNS — cách domain name được resolve
  - Load Balancing — phân phối traffic (Round Robin, Least Connections)
  - Ports & Protocols: TCP vs UDP, các port thường gặp (5432 Postgres, 9092 Kafka, 8080 HTTP)
  - Firewall, VPN, Private vs Public network

### 2.6 Định dạng dữ liệu (Data Formats) → 📄 [Chi tiết](level-1-beginner/07_data_formats/README.md)

- Row-based vs Column-based storage
- File types: CSV, JSON, XML
- Big Data formats: Parquet, ORC, Avro

### ✅ Output Level 1
- Viết được script Python đọc/ghi file, gọi API
- Viết được SQL query phức tạp với JOIN, Window Functions
- Tự cài đặt và quản lý PostgreSQL
- Sử dụng Git thành thạo
- Hiểu Data Structures cơ bản và Big O notation
- Nắm được Data Engineering Lifecycle (4 giai đoạn)

---

## 3. Level 2 — Trung cấp (Intermediate)

> ⏱ Thời gian gợi ý: **4–6 tháng**

### 3.1 Data Warehouse & Data Modeling → 📄 [Chi tiết](level-2-intermediate/01_data_warehouse_modeling.md)

#### Khái niệm
- Data Warehouse vs Data Lake vs Data Lakehouse
- **Data Mart** — tập con của Data Warehouse, tổ chức theo business unit (Sales, Finance, Marketing)
- OLTP vs OLAP
- ETL vs ELT

#### Data Modeling
- Star Schema (Fact table + Dimension tables)
- Snowflake Schema
- Slowly Changing Dimensions (SCD Type 1, 2, 3)
- Data Vault (Hub, Link, Satellite)
- Kimball vs Inmon methodology

#### Công cụ thực hành
- **Google BigQuery**, **Amazon Redshift**, hoặc **Snowflake**
- Thiết kế schema cho 1 hệ thống e-commerce đơn giản
- Hiểu khái niệm **Data Hub** — trung tâm chia sẻ dữ liệu giữa các hệ thống

### 3.2 ETL/ELT Pipeline → 📄 [Chi tiết](level-2-intermediate/02_etl_elt_airflow.md)

#### Khái niệm
- Extract → Transform → Load (ETL)
- Extract → Load → Transform (ELT)
- Batch Processing vs Stream Processing
- Idempotency trong pipeline
- Data lineage & provenance

#### Công cụ Orchestration
- **Apache Airflow** (Ưu tiên học)
  - DAG, Task, Operator, Sensor
  - XCom, Variables, Connections
  - Scheduling & Backfill
  - TaskFlow API
- **Luigi** — task scheduling đơn giản hơn Airflow, tốt để hiểu khái niệm dependency graph
- **Prefect** hoặc **Dagster** (thay thế/bổ sung)

#### Modern Data Ingestion & Transformation (ELT)
- Managed ELT tools: **Airbyte**, **Fivetran**
- Data Transformation: **dbt (data build tool)** (Cực kỳ quan trọng)
  - SQL-based transformation, Jinja, Macros
  - Testing & Documentation với dbt
  - Materializations (Table, View, Incremental)

### 3.3 NoSQL Databases (Hiểu biết cơ bản) → 📄 [Chi tiết](level-2-intermediate/03_nosql.md)

| Loại | Database | Use case |
|---|---|---|
| Document | MongoDB | Semi-structured data, catalogs |
| Key-Value | Redis | Caching, session store |
| Column-family | Cassandra | Time-series, IoT data |
| Graph | Neo4j | Social network, recommendations |

- Hiểu CAP Theorem (Consistency, Availability, Partition tolerance)
- Khi nào dùng SQL vs NoSQL

### 3.4 Containerization — Docker → 📄 [Chi tiết](level-2-intermediate/04_docker.md)

- Image, Container, Dockerfile
- `docker build`, `docker run`, `docker-compose`
- Containerize một ứng dụng Python
- Docker network & volume
- Multi-stage builds
- Docker Compose cho multi-service setup

### 3.5 Cloud Computing (Chọn 1 cloud) → 📄 [Chi tiết](level-2-intermediate/05_cloud_computing.md)

#### AWS (Phổ biến nhất)
| Service | Mục đích |
|---|---|
| S3 | Object storage |
| RDS | Managed RDBMS |
| Redshift | Data Warehouse |
| Glue | ETL service |
| Lambda | Serverless compute |
| IAM | Access management |

#### GCP (Thay thế)
- Cloud Storage, BigQuery, Dataflow, Cloud Functions, Pub/Sub

#### Azure (Thay thế)
- Blob Storage, Synapse Analytics, Data Factory, Azure Functions

#### Serverless Options (cần biết khái niệm)
- **AWS Lambda** / **GCP Cloud Functions** / **Azure Functions** — xử lý sự kiện nhỏ, không cần máy chủ
- **Cloud Run** (GCP) — container serverless
- **AWS Glue** — serverless ETL managed service
- **AWS Athena** / **BigQuery** — serverless SQL query trên data lake
- Ưu điểm: không cần quản lý server, trả tiền theo lượng dùng

### 3.6 Data Quality & Testing → 📄 [Chi tiết](level-2-intermediate/06_data_quality_testing.md)

#### Data Quality
- Data validation: schema check, null check, range check
- **Great Expectations** hoặc **Soda**
- Data contract — định nghĩa "hợp đồng" giữa producer & consumer

#### Testing Pipeline — Phân loại (đủ cấp độ)

| Loại Test | Mô tả | Công cụ |
|---|---|---|
| **Unit Testing** | Kiểm tra từng function/transform đơn lẻ | `pytest`, `unittest` |
| **Integration Testing** | Kiểm tra nhiều component kết hợp (pipeline thật) | `pytest`, Docker Compose |
| **End-to-End Testing** | Chạy toàn bộ pipeline từ đầu đến cuối | `dbt test`, Airflow DAG test |
| **Functional Testing** | Xác nhận output đúng yêu cầu business | Manual + Automated |
| **Load Testing** | Kiểm tra hiệu năng dưới tải lớp | `Locust`, JMeter |
| **Smoke Testing** | Kiểm tra nhanh sau deploy — chạy được không? | Custom scripts |
| **A/B Testing** | So sánh 2 phiên bản pipeline — cái nào tốt hơn? | Feature flags |

### 3.7 Business Intelligence & Data Serving (Cơ bản) → 📄 [Chi tiết](level-2-intermediate/07_bi_data_serving.md)

> **Vị trí trong Lifecycle**: Đây là giai đoạn **Data Serving** — cuối cùng trong pipeline, các dữ liệu được phục vụ cho business.

#### BI Tools
| Tool | Mô tả | Mức độ |
|---|---|---|
| **Microsoft Power BI** | BI phổ biến nhất trong doanh nghiệp | 🔴 Nên biết |
| **Tableau** | Visualization mạnh, phổ biến trong analytics | 🔴 Nên biết |
| **Looker** (Google) | Semantic layer, LookML, tích hợp tốt BigQuery | 🟡 Bổ sung |
| **Apache Superset** | Open-source BI, tự host được | 🟡 Bổ sung |
| **Streamlit** | Tạo web app data trực tiếp bằng Python | 🟡 Bổ sung |
| **Metabase** | BI đơn giản, dễ setup cho team nhỏ | 🟡 Bổ sung |

#### Kết nối BI với Data Warehouse
- Khái niệm Semantic Layer — lớp định nghĩa business metrics
- Cached vs Live queries — hiệu năng vs fresh data
- Role-based access đến report

### ✅ Output Level 2
- Thiết kế được Data Warehouse schema (Star/Snowflake)
- Xây dựng ETL pipeline với Airflow
- Deploy ứng dụng bằng Docker
- Sử dụng cloud services cơ bản (S3, BigQuery, ...)
- Kiểm tra data quality tự động
- Xây dựng dashboard BI cơ bản (Power BI hoặc Tableau)
- Viết được Unit Test và Integration Test cho pipeline

---

## 4. Level 3 — Nâng cao (Advanced)

> ⏱ Thời gian gợi ý: **6–9 tháng**

### 4.1 Big Data Processing → 📄 [Chi tiết](level-3-advanced/01_apache_spark.md)

#### Apache Spark (Bắt buộc)
- Kiến trúc: Driver, Executor, Cluster Manager
- RDD, DataFrame, Dataset API
- **PySpark**: đọc/ghi dữ liệu, transformations, actions
- Spark SQL
- Partitioning & Bucketing
- Broadcast join, Shuffle
- Tuning: `spark.sql.shuffle.partitions`, memory config
- Đọc/ghi Parquet, ORC, Avro, Delta Lake

#### Hadoop Ecosystem (Khái niệm lịch sử)
- HDFS & Hive (chủ yếu để hiểu bối cảnh trước khi chuyển sang Cloud & Lakehouse)
- (MapReduce và YARN hiện tại ít được dùng trực tiếp, có thể lướt qua nhanh)

#### 🖧 Distributed Systems Basics (cần nắm trước khi học Spark/Kafka sâu)
- **CAP Theorem** — Consistency, Availability, Partition Tolerance (chỉ chọn được 2/3)
- **Latency vs Throughput** — trade-off cơ bản của mọi distributed system
- **Eventual Consistency** vs **Strong Consistency**
- **Horizontal Scaling** — thêm node vs Vertical Scaling — mạnh hơn node
- **Cluster Computing**: khái niệm cluster, job scheduling, distributed file systems
- YARN (Hadoop), Kubernetes — cluster management tools

### 4.2 Stream Processing (Real-time) → 📄 [Chi tiết](level-3-advanced/02_stream_processing_kafka.md)

#### Apache Kafka
- Producer, Consumer, Topic, Partition, Offset
- Consumer Group, Rebalancing
- Kafka Connect (Source & Sink connectors)
- Schema Registry (Avro/Protobuf)
- Kafka Streams cơ bản

#### Stream Processing Frameworks
- **Apache Flink** hoặc **Spark Structured Streaming**
- Windowing: Tumbling, Sliding, Session
- Watermark & Late data handling
- Exactly-once semantics

### 4.3 Messaging Systems → 📄 [Chi tiết](level-3-advanced/02_stream_processing_kafka.md)

> **Tại sao cần hiểu Messaging Systems?** — Đây là "xương sống" của kiến trúc microservices và real-time pipeline.

#### Khái niệm cốt lõi
- **Messages vs Streams**: Message = 1 event đơn; Stream = luồng event liên tục
- **Async vs Sync Communication**: Async (queue) giúp decouple, Sync (HTTP) giảm độ trễ khi cần response ngay
- **Best practices**: Idempotency, Dead Letter Queue (DLQ), Message ordering

#### Các công cụ Messaging

| Tool | Loại | Use Case | Level |
|---|---|---|---|
| **Apache Kafka** | Distributed Log / Stream | Real-time pipeline, Event sourcing | 🔴 Bắt buộc |
| **RabbitMQ** | Message Queue | Task queue, Microservice messaging | 🟡 Nên biết |
| **AWS SQS** | Managed Queue (AWS) | Decouple services trên AWS | 🟡 Nên biết |
| **AWS SNS** | Pub/Sub (AWS) | Fan-out notifications, Multi-subscriber | 🟡 Nên biết |
| **GCP Pub/Sub** | Managed Pub/Sub (GCP) | Real-time messaging trên GCP | 🟡 Nên biết |


### 4.4 Data Lake & Lakehouse → 📄 [Chi tiết](level-3-advanced/03_data_lake_lakehouse.md)

- **Delta Lake** & **Apache Iceberg** (Hai công nghệ dẫn đầu, nên biết cả hai)
  - ACID transactions trên data lake
  - Time travel, Schema evolution
  - MERGE, UPDATE, DELETE operations
  - Z-ordering, Data compaction, Partition pruning
- Medallion Architecture (Bronze → Silver → Gold)

### 4.5 Reverse ETL → 📄 [Chi tiết](level-3-advanced/06_reverse_etl.md)

> **Reverse ETL** = đưa dữ liệu **từ** Data Warehouse/Lake **ngược trở về** các tool operational (CRM, Ads, Sales...)

- **ETL vs Reverse ETL**:
  - ETL: Nguồn (APIs/DB) → Data Warehouse
  - Reverse ETL: Data Warehouse → Salesforce/HubSpot/Google Ads...
- **Use Cases**: Personalization, Customer segmentation, Operational analytics
- **Công cụ**: **Census**, **Hightouch**, **Segment** (Customer Data Platform)
- Đây là xu hướng quan trọng — DE cần biết để close the loop của Data Lifecycle


### 4.6 Infrastructure as Code, Kubernetes & CI/CD → 📄 [Chi tiết](level-3-advanced/04_terraform_k8s_cicd.md)

- **Terraform** — provisioning cloud resources
  - HCL syntax, State management
  - Modules, Variables, Outputs
  - Provider: AWS, GCP, Azure
- **OpenTofu** — open-source fork của Terraform (alternative, cùng HCL syntax)
- CI/CD cho data pipeline
  - GitHub Actions hoặc GitLab CI
  - CircleCI, ArgoCD (GitOps)
  - Automated testing & deployment
- **Kubernetes** cơ bản
  - Pod, Service, Deployment, ConfigMap, Secret
  - kubectl commands, Helm charts
  - AWS EKS, Google GKE — managed Kubernetes

### 4.7 Advanced SQL & Data Governance → 📄 [Chi tiết](level-3-advanced/05_advanced_sql_governance.md)

- Execution Plan (EXPLAIN ANALYZE)
- Index types: B-tree, Hash, GIN, GiST, BRIN
- Materialized Views & Partitioning
- Query optimization techniques
- **Data Catalog**: DataHub, OpenMetadata
- **Metadata Management**: thu thập, quản lý metadata tự động
- Data Lineage, PII masking, GDPR/CCPA
- **Data Interoperability**: chuẩn hóa để dữ liệu có thể chia sẻ giữa các hệ thống/team

### ✅ Output Level 3
- Xử lý dữ liệu lớn với Spark (batch & streaming)
- Xây dựng Kafka pipeline real-time
- Triển khai Delta Lake/Lakehouse
- Quản lý infrastructure bằng Terraform
- Tối ưu query & hệ thống
- Hiểu được toàn bộ các kiểu Messaging System và khi nào dùng Kafka vs RabbitMQ vs SQS
- Thiết kế Reverse ETL pipeline đưa dữ liệu trở lại operational tools

---

## 5. Level 4 — Chuyên gia (Expert)

> ⏱ Thời gian gợi ý: **6–12+ tháng** (liên tục cập nhật)

### 5.1 System Design, Architecture & Expert Topics → 📄 [Chi tiết](level-4-expert/01_system_design_architecture.md)

#### System Design cho Data Systems

- Thiết kế hệ thống data pipeline end-to-end
- Scalability patterns: horizontal vs vertical scaling
- High availability & Fault tolerance
- Disaster recovery & Backup strategies
- Cost optimization
- Capacity planning
- Multi-region architecture

### 5.2 Advanced Data Architecture → 📄 [Chi tiết](level-4-expert/02_advanced_data_architecture.md)

- Data Mesh — domain-oriented decentralized architecture
- **Data Fabric** — intelligent data integration layer, tự động kết nối data sources với metadata & AI
- Event-Driven Architecture (EDA)
- CQRS (Command Query Responsibility Segregation)
- Lambda Architecture vs Kappa Architecture
- Microservices cho data platform
- Change Data Capture (CDC) — Debezium
- **Metadata-first Architecture** — đặt Metadata làm trung tâm: dữ liệu chỉ có giá trị khi được hiểu (đi kèm metadata)

### 5.3 Performance Engineering → 📄 [Chi tiết](level-4-expert/03_performance_engineering.md)

- Distributed systems fundamentals
  - Consensus (Raft, Paxos)
  - Distributed transactions (2PC, Saga)
  - Consistent hashing
- Spark tuning nâng cao
  - Adaptive Query Execution (AQE)
  - Dynamic Partition Pruning
  - Custom partitioner
- Database internals: LSM Tree, B+ Tree, WAL

### 5.4 MLOps & GenAI/LLMOps Pipelines → 📄 [Chi tiết](level-4-expert/04_mlops_genai_llmops.md)

- Feature Store (Feast, Tecton)
- ML Pipeline integration, Data versioning (DVC, LakeFS)
- **Vector Databases** (Pinecone, Milvus, Qdrant, pgvector) cho RAG
- Xử lý dữ liệu phi cấu trúc (Unstructured Data) cho LLMs

### 5.5 Observability, Reliability & FinOps → 📄 [Chi tiết](level-4-expert/05_observability_finops.md)

- Data pipeline monitoring (Datadog, Grafana, Prometheus)
- SLA/SLO/SLI cho data systems
- Incident management & Alerting strategies
- Data observability platforms (Monte Carlo, Elementary)
- **FinOps (Cloud Cost Management)**: Theo dõi và tối ưu chi phí hạ tầng dữ liệu (BigQuery/Snowflake billing, resource tuning)

### 5.6 Security → 📄 [Chi tiết](level-4-expert/06_security.md)

- **Authentication vs Authorization** — xác thực (là ai?) vs phân quyền (làm gì được?)
- Encryption at rest & in transit
- Role-Based Access Control (RBAC)
- Row-level & Column-level security
- Data masking & tokenization
- **Data Obfuscation** — ẩn dữ liệu nhạy cảm bằng nhiều kỹ thuật (masking, pseudonymization, generalization)
- Network security (VPC, VPN, Private endpoints)
- Secret management (Vault, AWS Secrets Manager)

#### Privacy & Compliance Regulations
| Quy định | Phạm vi | Nội dung chính |
|---|---|---|
| **GDPR** | EU | Bảo vệ dữ liệu cá nhân, quyền được xóa |
| **ECPA** | US | Bảo vệ giao tiếp điện tử và dữ liệu cá nhân |
| **EU AI Act** | EU | Quản lý rủi ro AI, yêu cầu minh bạch AI system |
| **CCPA** | California | Tương tự GDPR cho thị trường Mỹ |


### 5.7 Leadership & Soft Skills → 📄 [Chi tiết](level-4-expert/07_leadership_soft_skills.md)

- Technical documentation writing
- Architecture Decision Records (ADR)
- Mentoring junior engineers
- Cross-team collaboration
- Stakeholder management
- Cost-benefit analysis cho technical decisions

### ✅ Output Level 4
- Thiết kế kiến trúc data platform end-to-end
- Giải quyết vấn đề scale & performance phức tạp
- Đưa ra quyết định kiến trúc có cân nhắc trade-off
- Dẫn dắt team về mặt technical

---

## 6. Công cụ & Công nghệ tổng hợp

### Bảng tổng hợp theo category

| Category | Tools/Technologies | Priority |
|---|---|---|
| **Languages** | Python, SQL, (Scala/Java optional) | 🔴 Bắt buộc |
| **RDBMS** | PostgreSQL, MySQL | 🔴 Bắt buộc |
| **NoSQL** | MongoDB, Redis, Cassandra | 🟡 Nên học |
| **Data Warehouse** | BigQuery, Snowflake, Redshift | 🔴 Bắt buộc |
| **Batch Processing** | Apache Spark (PySpark) | 🔴 Bắt buộc |
| **Stream Processing** | Apache Kafka, Flink | 🔴 Bắt buộc |
| **Messaging** | Kafka, RabbitMQ, AWS SQS/SNS | 🔴 Bắt buộc |
| **Orchestration** | Apache Airflow, Dagster, Luigi | 🔴 Bắt buộc |
| **Lakehouse** | Delta Lake, Iceberg | 🔴 Bắt buộc |
| **Containerization** | Docker, Kubernetes | 🔴 Bắt buộc |
| **IaC** | Terraform, OpenTofu | 🟡 Nên học |
| **Cloud** | AWS / GCP / Azure (chọn 1) | 🔴 Bắt buộc |
| **CI/CD** | GitHub Actions, GitLab CI, ArgoCD | 🟡 Nên học |
| **Data Quality** | Great Expectations, Soda | 🟡 Nên học |
| **Transformation** | dbt (data build tool) | 🔴 Bắt buộc |
| **BI Tools** | Power BI, Tableau, Looker, Superset | 🟡 Nên học |
| **Reverse ETL** | Census, Hightouch, Segment | 🟢 Bổ sung |
| **Monitoring** | Grafana, Datadog, Prometheus | 🟢 Bổ sung |
| **Data Catalog** | DataHub, OpenMetadata | 🟢 Bổ sung |

### Công cụ bổ sung đáng chú ý

- **Airbyte / Fivetran** — Modern Data Ingestion (EL)
- **Apache Superset / Metabase** — BI/Visualization
- **Trino (Presto)** — Distributed SQL query engine
- **Vector DBs** — Pinecone, Milvus, pgvector (cho GenAI/RAG)
- **RabbitMQ** — Message queue cho microservices
- **AWS SQS / SNS** — Managed messaging (AWS ecosystem)
- **Census / Hightouch** — Reverse ETL tools

---

## 7. Lộ trình thời gian gợi ý

```
Tháng 1–2    ▸ Python + SQL cơ bản
Tháng 3–4    ▸ PostgreSQL + Linux + Git + API
Tháng 5–6    ▸ Data Warehouse + Data Modeling
Tháng 7–8    ▸ Airflow + Docker + ETL Pipeline
Tháng 9–10   ▸ Cloud (AWS/GCP) + NoSQL
Tháng 11–13  ▸ Spark + PySpark
Tháng 14–16  ▸ Kafka + Stream Processing
Tháng 17–18  ▸ Delta Lake + Terraform + K8s
Tháng 19–24  ▸ System Design + Architecture + Expert topics
Tháng 24+    ▸ Liên tục cập nhật, đào sâu chuyên môn
```

> **Lưu ý**: Thời gian trên là ước tính cho người học part-time (2–3 giờ/ngày). Nếu học full-time có thể rút ngắn 40–50%.

---

## 8. Tài nguyên học tập

### Sách
| Sách | Tác giả | Level |
|---|---|---|
| Designing Data-Intensive Applications | Martin Kleppmann | Intermediate–Expert |
| Fundamentals of Data Engineering | Joe Reis & Matt Housley | Beginner–Advanced |
| The Data Warehouse Toolkit | Ralph Kimball | Intermediate |
| Spark: The Definitive Guide | Chambers & Zaharia | Intermediate |
| Kafka: The Definitive Guide | Narkhede et al. | Intermediate |

### Khóa học online
- **DataCamp** — Data Engineering track
- **Coursera** — Google Data Engineering Professional Certificate
- **Udemy** — The Complete Data Engineering Bootcamp
- **Zach Wilson's Data Engineering Bootcamp** (free on YouTube)

### Chứng chỉ (Certificates)
| Chứng chỉ | Provider | Level |
|---|---|---|
| Google Cloud Professional Data Engineer | Google | Advanced |
| AWS Data Engineer Associate | Amazon | Intermediate |
| Databricks Data Engineer Associate | Databricks | Intermediate |
| Snowflake SnowPro Core | Snowflake | Intermediate |

### Cộng đồng & Blog
- **r/dataengineering** (Reddit)
- **Seattle Data Guy** (Blog & YouTube)
- **Start Data Engineering** (Blog)
- **Data Engineering Weekly** (Newsletter)

---

## 🎯 Lời khuyên

1. **Học bằng cách làm project** — Đừng chỉ xem video, hãy xây dựng pipeline thực tế
2. **Bắt đầu nhỏ, scale dần** — Không cần học hết mọi thứ cùng lúc
3. **SQL là vua** — Đầu tư thời gian vào SQL, nó sẽ theo bạn suốt sự nghiệp
4. **Cloud là bắt buộc** — Thị trường yêu cầu kinh nghiệm cloud, hãy tận dụng free tier
5. **Đọc sách "Designing Data-Intensive Applications"** — Cuốn sách kinh điển mà mọi DE nên đọc
6. **Xây dựng portfolio trên GitHub** — Showcase các project cá nhân
7. **Networking** — Tham gia cộng đồng, chia sẻ kiến thức
8. **Hiểu Data Engineering Lifecycle** — Khi gặp công cụ mới, luôn tự hỏi: nó phục vụ giai đoạn nào trong lifecycle?
9. **Bảo mật & Compliance là trach nhiệm** — Nắm GDPR, EU AI Act từ sớm, trước khi thị trường buộc bạn

---

> *Roadmap này được thiết kế linh hoạt. Hãy điều chỉnh theo mục tiêu cá nhân và yêu cầu thị trường. Chúc bạn thành công trên hành trình trở thành Data Engineer!* 🚀
