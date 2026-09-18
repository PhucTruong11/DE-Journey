# 📖 Operators, Sensors & XCom

## Operators — Các Loại Task

### PythonOperator (dùng nhiều nhất)

```python
def process(name, **kwargs):
    execution_date = kwargs['ds']        # Ngày chạy (YYYY-MM-DD)
    print(f"Processing {name} on {execution_date}")

task = PythonOperator(
    task_id="process_data",
    python_callable=process,
    op_kwargs={"name": "sales_data"},    # Truyền tham số
)
```

### BashOperator

```python
task = BashOperator(
    task_id="run_script",
    bash_command="python /scripts/etl.py {{ ds }}",  # Jinja template
)
```

### PostgresOperator (SQL)

```python
from airflow.providers.postgres.operators.postgres import PostgresOperator

task = PostgresOperator(
    task_id="create_table",
    postgres_conn_id="my_postgres",   # Connection ID trong Airflow UI
    sql="sql/create_tables.sql",
)
```

## Sensors — Đợi Điều Kiện

```python
from airflow.sensors.filesystem import FileSensor
from airflow.sensors.external_task import ExternalTaskSensor

# Đợi file xuất hiện
wait_file = FileSensor(
    task_id="wait_for_file",
    filepath="/data/incoming/daily.csv",
    poke_interval=60,        # Check mỗi 60 giây
    timeout=3600,            # Timeout sau 1 giờ
    mode="poke",             # poke (giữ slot) hoặc reschedule (nhả slot)
)

# Đợi DAG khác hoàn thành
wait_dag = ExternalTaskSensor(
    task_id="wait_for_upstream",
    external_dag_id="upstream_dag",
    external_task_id="final_task",
)
```

## XCom — Truyền Dữ Liệu Giữa Tasks

```python
def extract(**kwargs):
    data = {"count": 100, "status": "ok"}
    kwargs['ti'].xcom_push(key='result', value=data)   # Push

def transform(**kwargs):
    result = kwargs['ti'].xcom_pull(task_ids='extract', key='result')  # Pull
    print(f"Received: {result}")

extract_task = PythonOperator(task_id="extract", python_callable=extract)
transform_task = PythonOperator(task_id="transform", python_callable=transform)
extract_task >> transform_task
```

> ⚠️ XCom chỉ cho **dữ liệu nhỏ** (JSON serializable). Không truyền DataFrame qua XCom — dùng file/database thay thế.

---

## 💡 Tips

- `mode="reschedule"` cho Sensor chạy lâu → không chiếm worker slot
- XCom lưu trong metadata DB → chỉ truyền metadata, không truyền data lớn
- Dùng Jinja template `{{ ds }}` trong BashOperator để lấy execution date
