# 📖 DAG Basics — Viết DAG Đầu Tiên

## DAG cơ bản nhất

```python
from airflow import DAG
from airflow.operators.python import PythonOperator
from datetime import datetime

def hello():
    print("Hello from Airflow!")

with DAG(
    dag_id="my_first_dag",
    start_date=datetime(2024, 1, 1),
    schedule="@daily",          # Chạy hàng ngày
    catchup=False,              # Không chạy lại ngày cũ
) as dag:

    task_hello = PythonOperator(
        task_id="say_hello",
        python_callable=hello,
    )
```

## Operators phổ biến

```python
from airflow.operators.bash import BashOperator
from airflow.operators.python import PythonOperator
from airflow.operators.empty import EmptyOperator

# BashOperator — chạy bash command
extract = BashOperator(
    task_id="extract",
    bash_command="python extract.py",
)

# PythonOperator — chạy Python function
def transform_data():
    import pandas as pd
    df = pd.read_csv("/data/raw.csv")
    df_clean = df.dropna()
    df_clean.to_csv("/data/clean.csv", index=False)

transform = PythonOperator(
    task_id="transform",
    python_callable=transform_data,
)

# EmptyOperator — task rỗng (dùng làm checkpoint)
start = EmptyOperator(task_id="start")
end = EmptyOperator(task_id="end")
```

## Task Dependencies

```python
# Cách 1: Bitshift operators
start >> extract >> transform >> load >> end

# Cách 2: set_downstream / set_upstream
extract.set_downstream(transform)
transform.set_upstream(extract)

# Cách 3: Parallel tasks
start >> [extract_api, extract_db] >> transform >> load >> end
```

## Schedule expressions

| Expression | Ý nghĩa |
|-----------|---------|
| `@once` | Chạy 1 lần |
| `@hourly` | Mỗi giờ |
| `@daily` | Mỗi ngày (00:00 UTC) |
| `@weekly` | Mỗi tuần (Chủ nhật 00:00) |
| `@monthly` | Mỗi tháng (ngày 1, 00:00) |
| `0 6 * * *` | Mỗi ngày lúc 6:00 AM |
| `0 */2 * * *` | Mỗi 2 giờ |
| `None` | Không tự chạy (chỉ trigger manual) |

---

## 💡 Tips

- DAG file đặt trong folder `dags/` — Airflow auto detect
- `catchup=False` để không chạy lại các ngày trước `start_date`
- Mỗi `task_id` phải unique trong 1 DAG
- Không đặt code nặng ở top-level DAG file (Scheduler parse file này thường xuyên)
