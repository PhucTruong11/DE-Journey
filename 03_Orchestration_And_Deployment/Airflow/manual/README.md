# 📘 Apache Airflow — Manual Tổng Quan

> Folder này chứa toàn bộ tài liệu học Apache Airflow — công cụ orchestration **số 1** cho Data Engineer, dùng để lập lịch và quản lý data pipeline.

---

## 🎯 Mục Tiêu

- Hiểu Airflow là gì và giải quyết vấn đề gì
- Viết DAG (Directed Acyclic Graph) cơ bản
- Sử dụng Operators, Sensors, XCom
- Scheduling, Backfill, Retry
- TaskFlow API (cách viết hiện đại)
- Deploy Airflow với Docker Compose

---

## 📂 Cấu Trúc Folder

```
Airflow/
├── manual/                       ← 📘 Bạn đang ở đây
│   ├── README.md                 ← Tổng quan & điều hướng
│   ├── 01_concepts.md            ← Airflow là gì, kiến trúc, DAG, Task
│   ├── 02_dag_basics.md          ← Viết DAG đầu tiên, Operators, dependencies
│   ├── 03_operators_sensors.md   ← BashOperator, PythonOperator, Sensors, XCom
│   ├── 04_scheduling.md          ← Cron expression, Backfill, Catchup, SLA
│   ├── 05_taskflow_api.md        ← @task decorator, modern Airflow style
│   └── 06_deployment.md          ← Docker Compose setup, Connections, Variables
└── dags/                         ← (Sau này) Chứa các DAG file thực hành
```

---

## 🗺️ Lộ Trình Học

```
1. Concepts (Airflow giải quyết vấn đề gì?)
   ↓
2. DAG Basics (viết DAG đầu tiên)
   ↓
3. Operators & Sensors (các loại task)
   ↓
4. Scheduling (lập lịch, backfill)
   ↓
5. TaskFlow API (cách viết hiện đại, Pythonic)
   ↓
6. Deployment (chạy Airflow với Docker)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap chi tiết: `DE_Hub/roadmap/level-2-intermediate/02_etl_elt_airflow.md`
- 📊 Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## 🏗️ Kiến Trúc Airflow

```
┌─────────────────────────────────────────────┐
│                  Airflow                     │
├──────────┬──────────┬──────────┬────────────┤
│ Webserver│ Scheduler│ Executor │  Metadata  │
│  (UI)    │ (lập lịch│ (chạy    │    DB      │
│          │  DAGs)   │  tasks)  │ (PostgreSQL)│
└──────────┴──────────┴──────────┴────────────┘
         ↕               ↕
    ┌─────────┐    ┌──────────┐
    │  DAGs/  │    │  Workers │
    │ (Python │    │ (thực thi│
    │  files) │    │  tasks)  │
    └─────────┘    └──────────┘
```

---

## 📚 Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| Airflow Official Docs | Reference | https://airflow.apache.org/docs |
| Airflow Tutorial (Official) | Tutorial | https://airflow.apache.org/docs/apache-airflow/stable/tutorial |
| Astronomer Guides | Best practices | https://docs.astronomer.io/learn |
| Marc Lamberti (YouTube) | Video | https://www.youtube.com/@MarcLamworthy |
