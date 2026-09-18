# 📖 Scheduling — Lập Lịch & Backfill

## Cron Expression

```
┌───────────── minute (0-59)
│ ┌───────────── hour (0-23)
│ │ ┌───────────── day of month (1-31)
│ │ │ ┌───────────── month (1-12)
│ │ │ │ ┌───────────── day of week (0-6, 0=Sunday)
│ │ │ │ │
* * * * *
```

| Cron | Ý nghĩa |
|------|---------|
| `0 6 * * *` | Hàng ngày lúc 6:00 |
| `0 */2 * * *` | Mỗi 2 giờ |
| `30 8 * * 1-5` | 8:30 thứ 2-6 (weekdays) |
| `0 0 1 * *` | Đầu mỗi tháng (00:00 ngày 1) |
| `0 0 * * 0` | Mỗi Chủ nhật 00:00 |

## Backfill & Catchup

```python
with DAG(
    dag_id="daily_pipeline",
    start_date=datetime(2024, 1, 1),
    schedule="@daily",
    catchup=True,    # True: chạy lại tất cả ngày từ start_date
                     # False: chỉ chạy từ hôm nay
) as dag:
    ...
```

**Backfill thủ công từ CLI:**
```bash
airflow dags backfill daily_pipeline -s 2024-06-01 -e 2024-06-30
```

## SLA (Service Level Agreement)

```python
task = PythonOperator(
    task_id="critical_transform",
    python_callable=transform,
    sla=timedelta(hours=2),     # Alert nếu chạy quá 2 giờ
)
```

## Retry & Timeout

```python
with DAG(
    dag_id="my_dag",
    default_args={
        'retries': 3,                           # Retry 3 lần
        'retry_delay': timedelta(minutes=5),     # Đợi 5 phút giữa retries
        'retry_exponential_backoff': True,       # Tăng dần thời gian đợi
        'execution_timeout': timedelta(hours=1), # Timeout sau 1 giờ
    },
) as dag:
    ...
```
