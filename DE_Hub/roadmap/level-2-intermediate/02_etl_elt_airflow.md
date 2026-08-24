# ⚙️ ETL/ELT Pipeline & Apache Airflow

> Level: **Intermediate** | Thời gian gợi ý: **4–5 tuần**

---

## 📌 Tổng quan

ETL/ELT pipeline là **core skill** của Data Engineer — thu thập, biến đổi và nạp dữ liệu từ nhiều nguồn vào hệ thống phân tích.

---

## 1. Thiết kế Pipeline

### 1.1 Các thành phần

```
[Sources] → [Extract] → [Transform] → [Load] → [Destination]
  API          Pull        Clean         Insert     DWH
  Database     Ingest      Validate      Upsert     Data Lake
  Files        Stream      Enrich        Append     Dashboard
  Events                   Aggregate
```

### 1.2 Batch vs Streaming

| | Batch Processing | Stream Processing |
|---|---|---|
| **Xử lý** | Theo lô, định kỳ | Real-time, liên tục |
| **Latency** | Phút → giờ | Giây → mili-giây |
| **Tools** | Spark, Airflow, dbt | Kafka, Flink, Spark Streaming |
| **Use case** | Daily reports, DWH load | Fraud detection, real-time dashboard |
| **Complexity** | Thấp hơn | Cao hơn |

### 1.3 Nguyên tắc thiết kế Pipeline

| Nguyên tắc | Mô tả |
|---|---|
| **Idempotent** | Chạy lại N lần → cùng kết quả |
| **Atomic** | All or nothing — không có trạng thái partial |
| **Incremental** | Chỉ xử lý data mới/thay đổi (không full reload) |
| **Observable** | Logging, metrics, alerting đầy đủ |
| **Testable** | Unit test, integration test cho mỗi step |
| **Recoverable** | Có thể retry, backfill khi fail |

### 1.4 Incremental Load Strategies

```python
# Strategy 1: Timestamp-based
last_run = get_last_successful_run()
new_records = query(f"""
    SELECT * FROM source_table
    WHERE updated_at > '{last_run}'
""")

# Strategy 2: CDC (Change Data Capture)
# Dùng Debezium capture changes từ database binlog

# Strategy 3: Watermark
# Dùng high watermark column (auto-increment ID hoặc timestamp)
max_id = get_max_id_in_target()
new_records = query(f"SELECT * FROM source WHERE id > {max_id}")
```

---

## 2. Apache Airflow

### 2.1 Tổng quan

Airflow là **workflow orchestration tool** phổ biến nhất cho data pipeline.

**Core concepts:**

| Concept | Mô tả |
|---|---|
| **DAG** | Directed Acyclic Graph — workflow definition |
| **Task** | Một unit of work trong DAG |
| **Operator** | Template cho task (Python, Bash, SQL, ...) |
| **Sensor** | Wait for condition (file exists, API ready, ...) |
| **XCom** | Communication giữa tasks |
| **Connection** | Config kết nối external systems |
| **Variable** | Config values dùng chung |
| **Pool** | Giới hạn concurrent tasks |

### 2.2 Cài đặt

```bash
# Cài đặt bằng pip
pip install apache-airflow

# Hoặc Docker Compose (khuyên dùng cho local dev)
curl -LfO 'https://airflow.apache.org/docs/apache-airflow/2.8.0/docker-compose.yaml'
docker compose up -d

# Truy cập Web UI: http://localhost:8080
# Default: admin / admin
```

### 2.3 Viết DAG cơ bản

```python
from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator

# Default arguments cho tất cả tasks
default_args = {
    "owner": "data_team",
    "depends_on_past": False,
    "email_on_failure": True,
    "email": ["de-team@company.com"],
    "retries": 3,
    "retry_delay": timedelta(minutes=5),
}

# Định nghĩa DAG
with DAG(
    dag_id="daily_sales_pipeline",
    default_args=default_args,
    description="Daily sales data pipeline",
    schedule_interval="0 6 * * *",  # 6h sáng mỗi ngày
    start_date=datetime(2024, 1, 1),
    catchup=False,  # Không chạy lại các ngày quá khứ
    tags=["sales", "daily"],
) as dag:

    # Task 1: Extract
    def extract_sales_data(**context):
        execution_date = context["ds"]  # YYYY-MM-DD
        # Extract logic here
        data = fetch_from_api(date=execution_date)
        return data  # Return value → XCom

    extract = PythonOperator(
        task_id="extract_sales",
        python_callable=extract_sales_data,
    )

    # Task 2: Transform
    def transform_data(**context):
        # Pull data từ task trước qua XCom
        ti = context["ti"]
        raw_data = ti.xcom_pull(task_ids="extract_sales")
        # Transform logic
        cleaned = clean_and_validate(raw_data)
        return cleaned

    transform = PythonOperator(
        task_id="transform_sales",
        python_callable=transform_data,
    )

    # Task 3: Load
    load = BashOperator(
        task_id="load_to_warehouse",
        bash_command="python /scripts/load_sales.py --date {{ ds }}",
    )

    # Task 4: Quality check
    quality_check = PythonOperator(
        task_id="data_quality_check",
        python_callable=run_quality_checks,
    )

    # Dependencies
    extract >> transform >> load >> quality_check
```

### 2.4 TaskFlow API (Airflow 2.0+)

```python
from airflow.decorators import dag, task
from datetime import datetime

@dag(
    schedule_interval="@daily",
    start_date=datetime(2024, 1, 1),
    catchup=False,
)
def sales_pipeline():
    """Modern Airflow DAG using TaskFlow API."""

    @task()
    def extract(date: str) -> dict:
        """Extract sales data from API."""
        return fetch_sales(date)

    @task()
    def transform(raw_data: dict) -> dict:
        """Clean and validate data."""
        return clean_data(raw_data)

    @task()
    def load(cleaned_data: dict):
        """Load data to warehouse."""
        write_to_bigquery(cleaned_data)

    # XCom tự động qua return values
    raw = extract(date="{{ ds }}")
    cleaned = transform(raw)
    load(cleaned)

# Instantiate DAG
sales_pipeline()
```

### 2.5 Operators phổ biến

```python
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
from airflow.operators.empty import EmptyOperator
from airflow.providers.postgres.operators.postgres import PostgresOperator
from airflow.providers.google.cloud.operators.bigquery import BigQueryInsertJobOperator
from airflow.sensors.filesystem import FileSensor

# SQL Operator
create_table = PostgresOperator(
    task_id="create_staging_table",
    postgres_conn_id="postgres_dwh",
    sql="""
        CREATE TABLE IF NOT EXISTS staging.sales (
            id BIGINT,
            amount DECIMAL(12,2),
            sale_date DATE
        );
    """,
)

# Sensor — chờ file xuất hiện
wait_for_file = FileSensor(
    task_id="wait_for_csv",
    filepath="/data/incoming/sales_{{ ds }}.csv",
    poke_interval=60,    # Kiểm tra mỗi 60 giây
    timeout=3600,        # Timeout sau 1 giờ
    mode="poke",         # poke hoặc reschedule
)

# Branching
from airflow.operators.python import BranchPythonOperator

def choose_path(**context):
    if is_weekend(context["ds"]):
        return "skip_task"
    return "process_task"

branch = BranchPythonOperator(
    task_id="check_day",
    python_callable=choose_path,
)
```

### 2.6 Connections & Variables

```python
# Connection — quản lý trong Airflow UI hoặc CLI
# airflow connections add 'postgres_dwh' \
#   --conn-type 'postgres' \
#   --conn-host 'localhost' \
#   --conn-port 5432 \
#   --conn-login 'user' \
#   --conn-password 'pass' \
#   --conn-schema 'analytics'

# Sử dụng trong code
from airflow.hooks.postgres_hook import PostgresHook

hook = PostgresHook(postgres_conn_id="postgres_dwh")
records = hook.get_records("SELECT COUNT(*) FROM sales")

# Variables
from airflow.models import Variable
api_key = Variable.get("sales_api_key")
config = Variable.get("pipeline_config", deserialize_json=True)
```

### 2.7 Best Practices

| Practice | Mô tả |
|---|---|
| **DAG nhỏ, focused** | Mỗi DAG = 1 pipeline logic, không monolith |
| **Idempotent tasks** | Chạy lại cùng kết quả |
| **Không dùng XCom cho data lớn** | XCom lưu trong metadata DB, chỉ dùng cho metadata nhỏ |
| **Dùng Jinja templates** | `{{ ds }}`, `{{ execution_date }}` cho dynamic values |
| **Test DAGs** | `python dag_file.py` để verify syntax |
| **catchup=False** | Trừ khi cần backfill |
| **Set retries & alerts** | Retry 2-3 lần, email on failure |
| **Dùng TaskGroups** | Nhóm tasks related cho UI dễ đọc |

---

## 3. dbt (data build tool)

### Tổng quan
- Transform data **trong** Data Warehouse bằng SQL
- Version control, testing, documentation tự động
- Phù hợp cho ELT workflow

```sql
-- models/staging/stg_orders.sql
WITH source AS (
    SELECT * FROM {{ source('raw', 'orders') }}
),
cleaned AS (
    SELECT
        id AS order_id,
        CAST(customer_id AS INTEGER) AS customer_id,
        CAST(total AS DECIMAL(12,2)) AS total_amount,
        CAST(created_at AS TIMESTAMP) AS created_at,
        status
    FROM source
    WHERE id IS NOT NULL
)
SELECT * FROM cleaned

-- models/marts/fct_daily_sales.sql
SELECT
    DATE_TRUNC('day', o.created_at) AS sale_date,
    COUNT(DISTINCT o.order_id) AS order_count,
    SUM(o.total_amount) AS total_revenue,
    COUNT(DISTINCT o.customer_id) AS unique_customers
FROM {{ ref('stg_orders') }} o
WHERE o.status = 'completed'
GROUP BY 1
```

```yaml
# models/staging/schema.yml — Testing
models:
  - name: stg_orders
    columns:
      - name: order_id
        tests:
          - not_null
          - unique
      - name: total_amount
        tests:
          - not_null
          - dbt_utils.accepted_range:
              min_value: 0
```

---

## ✅ Checklist

- [ ] Hiểu ETL vs ELT, Batch vs Streaming
- [ ] Nắm nguyên tắc thiết kế pipeline (idempotent, atomic, incremental)
- [ ] Cài đặt và sử dụng Airflow (Docker)
- [ ] Viết DAG cơ bản (PythonOperator, BashOperator)
- [ ] Sử dụng TaskFlow API
- [ ] Hiểu Connections, Variables, XCom
- [ ] Sử dụng Sensors và Branching
- [ ] Biết dbt cơ bản (models, tests, sources)
- [ ] Apply best practices cho Airflow
