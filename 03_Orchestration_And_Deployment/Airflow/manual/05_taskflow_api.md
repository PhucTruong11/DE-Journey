# 📖 TaskFlow API — Airflow Hiện Đại

> TaskFlow API (Airflow 2.0+) — cách viết DAG **Pythonic** hơn, dùng decorators thay vì Operators.

## So sánh: Traditional vs TaskFlow

### Traditional (cũ)

```python
def _extract(**kwargs):
    data = [1, 2, 3]
    kwargs['ti'].xcom_push(key='data', value=data)

def _transform(**kwargs):
    data = kwargs['ti'].xcom_pull(task_ids='extract', key='data')
    return [x * 2 for x in data]

extract = PythonOperator(task_id="extract", python_callable=_extract)
transform = PythonOperator(task_id="transform", python_callable=_transform)
extract >> transform
```

### TaskFlow (mới) ✅

```python
from airflow.decorators import dag, task
from datetime import datetime

@dag(
    dag_id="taskflow_etl",
    start_date=datetime(2024, 1, 1),
    schedule="@daily",
    catchup=False,
)
def etl_pipeline():

    @task()
    def extract():
        return [1, 2, 3]       # Auto XCom push

    @task()
    def transform(data):
        return [x * 2 for x in data]   # Auto XCom pull

    @task()
    def load(data):
        print(f"Loading {len(data)} records")

    # Dependencies tự động từ function calls
    raw = extract()
    cleaned = transform(raw)
    load(cleaned)

etl_pipeline()   # Phải gọi để register DAG
```

## Lợi ích TaskFlow

| Traditional | TaskFlow |
|------------|----------|
| XCom push/pull thủ công | Auto XCom qua return/params |
| Dependencies khai báo riêng | Dependencies từ function calls |
| Nhiều boilerplate code | Code ngắn gọn, Pythonic |
| Khó đọc khi DAG phức tạp | Rõ ràng như Python function |

## Multiple outputs

```python
@task(multiple_outputs=True)
def extract():
    return {
        "users": [{"id": 1}],
        "orders": [{"id": 101}],
    }

@task()
def process_users(users):
    print(f"Processing {len(users)} users")

result = extract()
process_users(result["users"])
```

---

## 💡 Tips

- Ưu tiên TaskFlow API cho DAG mới (Airflow 2.0+)
- Vẫn cần Traditional Operators cho BashOperator, PostgresOperator...
- Có thể mix TaskFlow + Traditional trong cùng 1 DAG
