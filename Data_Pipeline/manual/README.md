# 📘 Data Pipeline — Manual Tổng Quan

> Folder này chứa các **project pipeline end-to-end** thực tế, kết hợp nhiều công cụ đã học (Python, SQL, Docker, Airflow, dbt...) thành một hệ thống hoàn chỉnh.

---

## 🎯 Mục Tiêu

- Xây dựng data pipeline hoàn chỉnh từ Extract → Transform → Load
- Kết hợp nhiều công cụ: Python + SQL + Docker + Airflow + dbt
- Hiểu ETL vs ELT trong thực tế
- Thực hành Data Quality, Monitoring, Error Handling
- Chuẩn bị portfolio cho phỏng vấn

---

## 📂 Cấu Trúc Folder

```
Data_Pipeline/
├── manual/                        ← 📘 Bạn đang ở đây
│   ├── README.md                  ← Tổng quan & điều hướng
│   ├── 01_etl_vs_elt.md           ← So sánh ETL vs ELT, khi nào dùng cái nào
│   ├── 02_batch_vs_streaming.md   ← Batch processing vs Stream processing
│   └── 03_pipeline_patterns.md    ← Idempotency, Error handling, Retry, Logging
├── project_01_csv_to_postgres/    ← (Sau này) Pipeline đơn giản: CSV → PostgreSQL
├── project_02_api_to_dwh/         ← (Sau này) Pipeline: API → Transform → DWH
└── project_03_full_elt/           ← (Sau này) Full ELT: Source → Airflow → dbt → BI
```

---

## 🗺️ Lộ Trình Học

```
1. ETL vs ELT (hiểu concept trước)
   ↓
2. Batch vs Streaming (2 paradigm chính)
   ↓
3. Pipeline Patterns (best practices)
   ↓
4. Project 01: CSV → PostgreSQL (pipeline đơn giản nhất)
   ↓
5. Project 02: API → Transform → DWH (thêm data source thực tế)
   ↓
6. Project 03: Full ELT với Airflow + dbt (pipeline production-grade)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 ETL/ELT Roadmap: `DE_Hub/roadmap/level-2-intermediate/02_etl_elt_airflow.md`
- 📄 Data Warehouse: `DE_Hub/roadmap/level-2-intermediate/01_data_warehouse_modeling.md`
- 📄 Projects list: `DE_Hub/roadmap/projects_and_exercises.md`
- 📊 Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## 🔄 Data Pipeline Lifecycle

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ EXTRACT  │ →  │   LOAD   │ →  │TRANSFORM │ →  │  SERVE   │
│          │    │          │    │          │    │          │
│ • API    │    │ • Raw    │    │ • Clean  │    │ • BI     │
│ • CSV    │    │   layer  │    │ • Enrich │    │ • API    │
│ • DB     │    │ • S3/GCS │    │ • dbt    │    │ • ML     │
│ • Kafka  │    │ • DWH    │    │ • Spark  │    │ • Report │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
                    ↑ Orchestrated by: Airflow / Dagster ↑
```

---

## 📚 Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| Fundamentals of Data Engineering (sách) | Book | Joe Reis & Matt Housley |
| Data Engineering Zoomcamp | Free course | https://github.com/DataTalksClub/data-engineering-zoomcamp |
| Start Data Engineering (blog) | Blog | https://www.startdataengineering.com |
| Darshil Parmar (YouTube) | Video | https://www.youtube.com/@DarshilParmar |
