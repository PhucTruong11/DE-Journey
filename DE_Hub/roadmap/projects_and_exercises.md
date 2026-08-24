# 🛠️ Projects & Bài tập ôn luyện — Data Engineering

> Danh sách projects từ mini → trung bình và bài tập cho từng phần trong roadmap.
> Mỗi project đều có mô tả, kỹ năng rèn luyện, và gợi ý tech stack.

---

## 📋 Mục lục

1. [Level 1 — Beginner Projects](#level-1--beginner)
2. [Level 2 — Intermediate Projects](#level-2--intermediate)
3. [Level 3 — Advanced Projects](#level-3--advanced)
4. [Level 4 — Expert Projects](#level-4--expert)
5. [Bài tập ôn luyện theo chủ đề](#bài-tập-ôn-luyện-theo-chủ-đề)

---

## Level 1 — Beginner

### 🟢 Mini Project 1: Web Scraper → CSV

| | |
|---|---|
| **Mô tả** | Viết script Python crawl dữ liệu từ 1 website (giá sản phẩm, tin tức, thời tiết) và lưu vào CSV |
| **Kỹ năng** | Python, requests/BeautifulSoup, file I/O, CSV |
| **Thời gian** | 1–2 ngày |

**Yêu cầu:**
- [ ] Crawl ít nhất 100 records từ website
- [ ] Xử lý errors (timeout, 404, rate limit)
- [ ] Lưu ra file CSV với header rõ ràng
- [ ] Thêm logging (không dùng print)
- [ ] Dùng virtual environment + requirements.txt

**Gợi ý website:** fakestoreapi.com, openweathermap.org, jsonplaceholder.typicode.com

---

### 🟢 Mini Project 2: API Data Collector

| | |
|---|---|
| **Mô tả** | Gọi REST API để lấy dữ liệu, xử lý pagination, lưu vào JSON/CSV |
| **Kỹ năng** | Python, requests, API, JSON, pagination |
| **Thời gian** | 2–3 ngày |

**Yêu cầu:**
- [ ] Gọi API có authentication (API key hoặc token)
- [ ] Xử lý pagination (lấy tất cả pages)
- [ ] Retry logic khi gặp lỗi 5xx hoặc 429
- [ ] Lưu ra JSON Lines (.jsonl) format
- [ ] Config API key bằng `.env` file (không hardcode)

**Gợi ý API:** GitHub API, Spotify API, CoinGecko API, NewsAPI

---

### 🟢 Mini Project 3: SQL Challenge — E-commerce Analysis

| | |
|---|---|
| **Mô tả** | Tạo database e-commerce trên PostgreSQL, load sample data, viết complex queries |
| **Kỹ năng** | SQL, PostgreSQL, data modeling cơ bản |
| **Thời gian** | 3–5 ngày |

**Yêu cầu:**
- [ ] Tạo tables: `customers`, `products`, `orders`, `order_items`
- [ ] Load sample data (ít nhất 1000 orders)
- [ ] Viết queries sau:
  - Top 10 khách hàng theo doanh thu
  - Doanh thu theo tháng (12 tháng gần nhất)
  - Products chưa bao giờ được mua
  - Customers không đặt hàng trong 90 ngày qua
  - Running total doanh thu theo ngày
  - Rank sản phẩm theo doanh thu trong mỗi category (Window Function)
  - Month-over-month growth rate
  - Cohort analysis: retention rate theo tháng đăng ký

**Gợi ý data:** Tự generate bằng Python (Faker library) hoặc dùng Kaggle datasets

---

### 🟢 Mini Project 4: File Format Converter

| | |
|---|---|
| **Mô tả** | Viết CLI tool chuyển đổi giữa CSV ↔ JSON ↔ Parquet |
| **Kỹ năng** | Python, pandas, argparse, file formats |
| **Thời gian** | 1–2 ngày |

**Yêu cầu:**
- [ ] CLI: `python converter.py --input data.csv --output data.parquet`
- [ ] Hỗ trợ: CSV, JSON, JSON Lines, Parquet
- [ ] Validate input file tồn tại
- [ ] Hiển thị schema và row count sau khi convert
- [ ] Unit tests cho mỗi conversion

---

### 🟢 Mini Project 5: Bash Automation Scripts

| | |
|---|---|
| **Mô tả** | Viết bộ bash scripts tự động hóa các tác vụ data thường gặp |
| **Kỹ năng** | Bash, Linux commands, cron |
| **Thời gian** | 2–3 ngày |

**Scripts cần viết:**
- [ ] `backup_db.sh` — Backup PostgreSQL database, nén, đặt tên theo ngày
- [ ] `monitor_disk.sh` — Kiểm tra disk usage, alert nếu > 80%
- [ ] `process_logs.sh` — Parse log file, đếm ERROR/WARN, tạo report
- [ ] `sync_data.sh` — Rsync data giữa 2 directories
- [ ] Setup cron job chạy backup mỗi ngày lúc 2h sáng

---

## Level 2 — Intermediate

### 🟡 Project 6: ETL Pipeline — API → PostgreSQL → Dashboard

| | |
|---|---|
| **Mô tả** | Xây dựng pipeline hoàn chỉnh: extract từ API, transform, load vào PostgreSQL |
| **Kỹ năng** | Python, SQL, ETL design, Docker |
| **Thời gian** | 1 tuần |

**Yêu cầu:**
- [ ] Extract data từ public API hàng ngày
- [ ] Transform: clean, validate, deduplicate
- [ ] Load vào PostgreSQL (staging → production tables)
- [ ] Incremental load (chỉ lấy data mới)
- [ ] Idempotent — chạy lại không duplicate
- [ ] Dockerize toàn bộ (docker-compose: app + postgres)
- [ ] Logging đầy đủ
- [ ] Data quality checks sau khi load

**Gợi ý:** Weather data pipeline, Stock price pipeline, Exchange rate pipeline

---

### 🟡 Project 7: Airflow DAG — Multi-source Pipeline

| | |
|---|---|
| **Mô tả** | Dùng Airflow orchestrate pipeline lấy data từ nhiều sources, transform, load vào DWH |
| **Kỹ năng** | Airflow, Python, SQL, Docker |
| **Thời gian** | 1–2 tuần |

**Yêu cầu:**
- [ ] Setup Airflow bằng Docker Compose
- [ ] DAG 1: Extract từ API → staging table
- [ ] DAG 2: Extract từ CSV files → staging table
- [ ] DAG 3: Transform staging → dimension + fact tables (Star Schema)
- [ ] Sử dụng: PythonOperator, PostgresOperator, Sensors
- [ ] XCom để truyền metadata giữa tasks
- [ ] Email alert khi pipeline fail
- [ ] Backfill cho 7 ngày trước
- [ ] Documentation cho mỗi DAG

---

### 🟡 Project 8: Data Warehouse — E-commerce Analytics

| | |
|---|---|
| **Mô tả** | Thiết kế và xây dựng DWH hoàn chỉnh cho hệ thống e-commerce |
| **Kỹ năng** | Data Modeling, Star Schema, SCD, SQL |
| **Thời gian** | 1–2 tuần |

**Yêu cầu:**
- [ ] Thiết kế Star Schema:
  - `fact_sales` (measures: quantity, amount, discount)
  - `dim_customers` (SCD Type 2)
  - `dim_products` (SCD Type 1)
  - `dim_dates` (pre-populated date dimension)
  - `dim_stores`
- [ ] ETL pipeline load data vào DWH
- [ ] Implement SCD Type 2 cho customers (track address changes)
- [ ] Tạo summary views / materialized views
- [ ] SQL queries cho business questions:
  - Revenue by region, category, time period
  - Customer lifetime value (CLV)
  - Product performance ranking
  - Seasonal trends

---

### 🟡 Project 9: Docker Development Environment

| | |
|---|---|
| **Mô tả** | Tạo bộ Docker Compose hoàn chỉnh cho DE local development |
| **Kỹ năng** | Docker, Docker Compose, networking |
| **Thời gian** | 3–5 ngày |

**Services cần setup:**
- [ ] PostgreSQL (với init scripts tạo schemas)
- [ ] Redis (caching layer)
- [ ] Airflow (webserver + scheduler + worker)
- [ ] Jupyter Notebook (cho exploration)
- [ ] pgAdmin hoặc Adminer (DB GUI)
- [ ] Mỗi service có healthcheck
- [ ] Persistent volumes cho data
- [ ] `.env` file cho configuration
- [ ] README.md hướng dẫn sử dụng

---

### 🟡 Project 10: Data Quality Framework

| | |
|---|---|
| **Mô tả** | Xây dựng framework kiểm tra data quality tự động |
| **Kỹ năng** | Python, Great Expectations/pytest, SQL |
| **Thời gian** | 3–5 ngày |

**Yêu cầu:**
- [ ] Define data quality rules bằng YAML config
- [ ] Checks: null %, duplicate %, range, format (email, phone)
- [ ] Row count anomaly detection (so với ngày trước)
- [ ] Generate HTML report kết quả
- [ ] Tích hợp vào Airflow DAG (chạy sau load step)
- [ ] Alert qua Slack/Email khi fail
- [ ] Unit tests cho framework

---

## Level 3 — Advanced

### 🔴 Project 11: PySpark — Big Data Processing

| | |
|---|---|
| **Mô tả** | Xử lý dataset lớn (>1GB) bằng PySpark, optimized pipeline |
| **Kỹ năng** | PySpark, Spark SQL, performance tuning |
| **Thời gian** | 1–2 tuần |

**Yêu cầu:**
- [ ] Download large dataset (NYC Taxi, Amazon Reviews, hoặc Stack Overflow)
- [ ] Spark jobs:
  - Đọc raw data (CSV/JSON) → transform → ghi Parquet (partitioned)
  - Aggregation: theo time, location, category
  - Window functions: ranking, running totals
  - Join: enrich data với lookup tables
- [ ] Performance optimization:
  - Repartition/coalesce
  - Broadcast join cho bảng nhỏ
  - Giảm shuffle
  - Caching
- [ ] So sánh execution time trước/sau optimization
- [ ] Spark UI analysis (screenshot kèm giải thích)

**Datasets gợi ý:**
- NYC Taxi Trip Data (~20GB/year)
- Amazon Product Reviews (~34GB)
- Stack Overflow Data Dump

---

### 🔴 Project 12: Kafka Real-time Pipeline

| | |
|---|---|
| **Mô tả** | Xây dựng real-time data pipeline với Kafka |
| **Kỹ năng** | Kafka, Python, Docker, stream processing |
| **Thời gian** | 1–2 tuần |

**Yêu cầu:**
- [ ] Setup Kafka + Zookeeper + Schema Registry (Docker Compose)
- [ ] Producer: simulate real-time events (orders, clicks, IoT sensors)
- [ ] Consumer group: 3 consumers xử lý parallel
- [ ] Schema Registry: define Avro schema cho messages
- [ ] Stream processing (Spark Structured Streaming hoặc Flink):
  - Windowed aggregation (mỗi 5 phút)
  - Anomaly detection (spike detection)
- [ ] Sink: ghi processed data vào PostgreSQL hoặc S3
- [ ] Monitoring: Kafka UI để xem topics, consumer lag
- [ ] Exactly-once processing guarantee

---

### 🔴 Project 13: Data Lakehouse với Delta Lake

| | |
|---|---|
| **Mô tả** | Xây dựng Lakehouse architecture với Medallion pattern |
| **Kỹ năng** | Delta Lake, PySpark, data architecture |
| **Thời gian** | 1–2 tuần |

**Yêu cầu:**
- [ ] Setup: Spark + Delta Lake (local hoặc Databricks Community Edition)
- [ ] Medallion Architecture:
  - **Bronze**: Ingest raw data (CSV, JSON, API) → Delta tables
  - **Silver**: Clean, deduplicate, validate, conform
  - **Gold**: Business aggregations, KPIs
- [ ] Delta Lake features:
  - MERGE (upsert) cho incremental updates
  - Time travel: query data ở version trước
  - Schema evolution: thêm column mới
  - OPTIMIZE + Z-ORDER
  - VACUUM old files
- [ ] Orchestrate bằng Airflow hoặc script
- [ ] Data quality checks ở mỗi layer

---

### 🔴 Project 14: Infrastructure as Code

| | |
|---|---|
| **Mô tả** | Dùng Terraform provision cloud infrastructure cho data platform |
| **Kỹ năng** | Terraform, AWS/GCP, CI/CD |
| **Thời gian** | 1 tuần |

**Yêu cầu (AWS):**
- [ ] Terraform modules cho:
  - S3 buckets (raw, processed, curated) với lifecycle policies
  - RDS PostgreSQL instance
  - IAM roles và policies
  - VPC + Security Groups
- [ ] Remote state (S3 + DynamoDB)
- [ ] Variables cho dev/staging/prod environments
- [ ] CI/CD: GitHub Actions chạy `terraform plan` trên PR, `apply` trên merge
- [ ] Outputs: connection strings, bucket names
- [ ] `terraform destroy` script cho cleanup

**Nếu dùng free tier:** Có thể dùng LocalStack (simulate AWS locally)

---

## Level 4 — Expert

### 🔴 Project 15: End-to-End Data Platform

| | |
|---|---|
| **Mô tả** | Thiết kế và xây dựng data platform hoàn chỉnh — "Capstone Project" |
| **Kỹ năng** | Tất cả skills: pipeline, DWH, streaming, IaC, monitoring |
| **Thời gian** | 3–4 tuần |

**Architecture:**
```
Sources (API, DB, Files)
    │
    ▼
Ingestion Layer (Python scripts / Kafka)
    │
    ▼
Data Lake (S3/Local) — Bronze/Silver/Gold (Delta Lake)
    │
    ▼
Data Warehouse (PostgreSQL / BigQuery)
    │
    ▼
BI / Analytics (Metabase / Superset)
    │
    ▼
Monitoring (Grafana / custom dashboard)
```

**Yêu cầu:**
- [ ] **Ingestion**: Ít nhất 3 data sources (API + Database + Files)
- [ ] **Storage**: Data Lake với Medallion Architecture
- [ ] **Processing**: Batch (Spark) + Streaming (Kafka) pipeline
- [ ] **Warehouse**: Star Schema DWH với SCD
- [ ] **Orchestration**: Airflow DAGs cho tất cả pipelines
- [ ] **Quality**: Automated data quality checks
- [ ] **Monitoring**: Dashboard hiển thị pipeline health
- [ ] **Infrastructure**: Docker Compose (hoặc Terraform cho cloud)
- [ ] **CI/CD**: GitHub Actions cho automated testing + deployment
- [ ] **Documentation**: Architecture diagram, README, ADRs
- [ ] **Testing**: Unit tests + integration tests

---

### 🔴 Project 16: System Design Document

| | |
|---|---|
| **Mô tả** | Viết system design document cho 3 scenarios thực tế |
| **Kỹ năng** | System Design, technical writing, architecture |
| **Thời gian** | 1 tuần |

**Scenarios:**
1. **Real-time Fraud Detection System**
   - Input: 10M transactions/day
   - Latency: < 100ms
   - Components: Kafka, Flink, ML model, Redis

2. **Social Media Analytics Platform**
   - Input: 1B events/day (clicks, likes, shares)
   - Batch + Real-time processing
   - Multi-tenant dashboard

3. **IoT Data Platform**
   - Input: 100K sensors, 1 reading/second
   - Time-series storage
   - Anomaly detection + alerting

**Mỗi design cần có:**
- [ ] Requirements (functional + non-functional)
- [ ] Scale estimation (storage, throughput, QPS)
- [ ] High-level architecture diagram
- [ ] Component deep dive
- [ ] Data model / schema
- [ ] Trade-offs và alternatives
- [ ] Cost estimation

---

## Bài tập ôn luyện theo chủ đề

### 📝 Python

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Viết function đọc CSV, xử lý null values, ghi ra Parquet | ⭐ |
| 2 | Implement decorator `@timer` và `@retry(max=3)` | ⭐⭐ |
| 3 | Viết class `DataValidator` validate schema, null, range | ⭐⭐ |
| 4 | Xây dựng simple ETL framework (extract → transform → load) | ⭐⭐⭐ |
| 5 | Viết async script download 100 files cùng lúc (aiohttp) | ⭐⭐⭐ |
| 6 | Implement producer-consumer pattern bằng `queue.Queue` | ⭐⭐ |
| 7 | Viết CLI tool bằng `argparse` hoặc `click` | ⭐ |
| 8 | Unit test với pytest: fixtures, parametrize, mocking | ⭐⭐ |

### 📝 SQL

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Viết query tính running total và moving average 7 ngày | ⭐⭐ |
| 2 | Cohort analysis: retention rate theo tháng đăng ký | ⭐⭐⭐ |
| 3 | Funnel analysis: conversion rate qua các step | ⭐⭐⭐ |
| 4 | Recursive CTE: tìm tất cả reports trong org hierarchy | ⭐⭐ |
| 5 | Sessionization: gom events thành sessions (gap 30 phút) | ⭐⭐⭐ |
| 6 | Pivot/Unpivot data | ⭐⭐ |
| 7 | MERGE/UPSERT pattern cho incremental load | ⭐⭐ |
| 8 | Viết query tối ưu với EXPLAIN ANALYZE, thêm index | ⭐⭐⭐ |

**Nền tảng luyện SQL:**
- [LeetCode — Database](https://leetcode.com/problemset/database/)
- [HackerRank — SQL](https://www.hackerrank.com/domains/sql)
- [DataLemur](https://datalemur.com) — SQL interview questions
- [SQLZoo](https://sqlzoo.net)
- [Mode Analytics SQL Tutorial](https://mode.com/sql-tutorial/)

### 📝 Data Modeling

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Thiết kế Star Schema cho hệ thống bán hàng | ⭐⭐ |
| 2 | Thiết kế schema cho streaming platform (Netflix-like) | ⭐⭐⭐ |
| 3 | Implement SCD Type 2 bằng SQL (MERGE statement) | ⭐⭐ |
| 4 | Tạo date dimension table (pre-populate 10 năm) | ⭐ |
| 5 | Thiết kế Data Vault model cho banking system | ⭐⭐⭐ |

### 📝 Airflow

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | DAG đơn giản: 3 PythonOperators sequential | ⭐ |
| 2 | DAG với branching: chạy task khác nhau theo điều kiện | ⭐⭐ |
| 3 | DAG với Sensor: chờ file xuất hiện rồi mới xử lý | ⭐⭐ |
| 4 | DAG dùng TaskFlow API + XCom | ⭐⭐ |
| 5 | DAG phức tạp: TaskGroups, SubDAGs, dynamic tasks | ⭐⭐⭐ |
| 6 | Setup custom Airflow plugin (Hook + Operator) | ⭐⭐⭐ |

### 📝 Docker

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Dockerfile cho Python app (multi-stage build) | ⭐⭐ |
| 2 | Docker Compose: Python app + PostgreSQL + Redis | ⭐⭐ |
| 3 | Optimize Docker image size (từ 1GB xuống <200MB) | ⭐⭐ |
| 4 | Docker networking: 2 containers giao tiếp qua network | ⭐⭐ |
| 5 | Health checks + auto-restart cho services | ⭐⭐ |

### 📝 Spark

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Đọc CSV → transform → ghi Parquet (partitioned by date) | ⭐ |
| 2 | Join 2 datasets + aggregation + window functions | ⭐⭐ |
| 3 | Optimize Spark job: giảm shuffle, broadcast join | ⭐⭐⭐ |
| 4 | So sánh performance: CSV vs Parquet vs Delta | ⭐⭐ |
| 5 | Spark Structured Streaming: đọc từ file source | ⭐⭐⭐ |

### 📝 Kafka

| # | Bài tập | Difficulty |
|---|---|---|
| 1 | Setup Kafka (Docker), tạo topic, produce + consume messages | ⭐ |
| 2 | Producer gửi JSON messages với key partitioning | ⭐⭐ |
| 3 | Consumer group: 3 consumers chia partitions | ⭐⭐ |
| 4 | Kafka Connect: PostgreSQL → Kafka (Debezium) | ⭐⭐⭐ |
| 5 | Stream processing: windowed aggregation | ⭐⭐⭐ |

---

## 💡 Tips khi làm Projects

1. **Bắt đầu nhỏ, mở rộng dần** — Đừng cố build hoàn hảo ngay từ đầu
2. **Document mọi thứ** — README, architecture diagram, decisions log
3. **Push lên GitHub** — Đây là portfolio của bạn
4. **Viết blog** — Chia sẻ quá trình học, giúp hiểu sâu hơn
5. **Dùng real data** — Kaggle, public APIs, government open data
6. **Review code** — Nhờ người khác review hoặc tự review sau 1 tuần
7. **Refactor** — Quay lại project cũ, cải thiện bằng kiến thức mới

---

## 📊 Tiến độ theo dõi

| Level | Project | Status |
|---|---|---|
| Beginner | #1 Web Scraper | ⬜ |
| Beginner | #2 API Collector | ⬜ |
| Beginner | #3 SQL Challenge | ⬜ |
| Beginner | #4 File Converter | ⬜ |
| Beginner | #5 Bash Scripts | ⬜ |
| Intermediate | #6 ETL Pipeline | ⬜ |
| Intermediate | #7 Airflow DAGs | ⬜ |
| Intermediate | #8 Data Warehouse | ⬜ |
| Intermediate | #9 Docker Env | ⬜ |
| Intermediate | #10 DQ Framework | ⬜ |
| Advanced | #11 PySpark | ⬜ |
| Advanced | #12 Kafka Pipeline | ⬜ |
| Advanced | #13 Delta Lakehouse | ⬜ |
| Advanced | #14 Terraform IaC | ⬜ |
| Expert | #15 Data Platform | ⬜ |
| Expert | #16 System Design | ⬜ |

> ⬜ = Chưa bắt đầu | 🔄 = Đang làm | ✅ = Hoàn thành
