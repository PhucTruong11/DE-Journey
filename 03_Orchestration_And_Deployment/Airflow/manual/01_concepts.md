# 📖 Airflow Concepts — Khái Niệm Cơ Bản

## Airflow là gì?

Apache Airflow là **workflow orchestration platform** — lập lịch, quản lý và giám sát data pipeline.

> "Airflow không xử lý data, Airflow **điều phối** việc xử lý data."

## Tại sao cần Airflow?

| Không có Airflow | Có Airflow |
|-----------------|-----------|
| Cron job đơn lẻ, không dependency | DAG quản lý dependency rõ ràng |
| Không biết task nào fail | UI hiển thị trạng thái từng task |
| Retry thủ công | Auto retry khi fail |
| Không backfill được | Backfill dễ dàng |
| Khó monitor | Logs, alerts, SLA tích hợp |

## Các khái niệm chính

| Khái niệm | Giải thích |
|-----------|-----------|
| **DAG** | Directed Acyclic Graph — đồ thị định hướng không vòng lặp. Định nghĩa workflow |
| **Task** | Một đơn vị công việc trong DAG |
| **Operator** | Template để tạo task (BashOperator, PythonOperator...) |
| **Sensor** | Task đặc biệt — đợi điều kiện xảy ra rồi mới tiếp tục |
| **XCom** | Cross-Communication — truyền dữ liệu nhỏ giữa các tasks |
| **Connection** | Thông tin kết nối đến hệ thống bên ngoài (DB, API, Cloud) |
| **Variable** | Biến cấu hình dùng chung trong DAGs |
| **Hook** | Interface kết nối đến hệ thống bên ngoài |
| **Pool** | Giới hạn số task chạy đồng thời |

## DAG ví dụ đơn giản

```
extract_data → transform_data → load_data → notify_slack
     ↓                                          ↑
check_quality ────────────────────────────────────
```

## Kiến trúc Airflow

```
┌─────────────────────────────────────────────┐
│              Airflow Architecture            │
├─────────────┬──────────────┬────────────────┤
│  Webserver  │  Scheduler   │   Executor     │
│  (Flask UI) │  (lập lịch)  │  (chạy tasks)  │
│  Port 8080  │  parse DAGs  │  Local/Celery/K8s│
├─────────────┴──────────────┴────────────────┤
│              Metadata Database               │
│           (PostgreSQL / MySQL)               │
└──────────────────────────────────────────────┘
```

## Executor Types

| Executor | Mô tả | Dùng khi |
|----------|--------|---------|
| **SequentialExecutor** | Chạy 1 task tại 1 thời điểm | Dev/test |
| **LocalExecutor** | Chạy parallel trên 1 máy | Nhỏ-vừa |
| **CeleryExecutor** | Distributed qua Celery workers | Production |
| **KubernetesExecutor** | Mỗi task = 1 Pod trên K8s | Scale lớn |
