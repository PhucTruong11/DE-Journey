# 📖 Deployment — Chạy Airflow Với Docker

## Quick Start: Docker Compose

```bash
# 1. Tải docker-compose.yaml chính thức
curl -LfO 'https://airflow.apache.org/docs/apache-airflow/2.8.1/docker-compose.yaml'

# 2. Tạo folders cần thiết
mkdir -p ./dags ./logs ./plugins ./config

# 3. Set AIRFLOW_UID
echo "AIRFLOW_UID=$(id -u)" > .env

# 4. Khởi tạo database
docker compose up airflow-init

# 5. Chạy Airflow
docker compose up -d

# 6. Truy cập UI: http://localhost:8080
# Username: airflow | Password: airflow
```

## Connections (kết nối DB/API)

Cách setup trong Airflow UI:
```
Admin → Connections → Add Connection

Connection Id: my_postgres
Connection Type: Postgres
Host: localhost
Schema: mydb
Login: admin
Password: secret
Port: 5432
```

Hoặc qua CLI:
```bash
airflow connections add 'my_postgres' \
    --conn-type 'postgres' \
    --conn-host 'localhost' \
    --conn-login 'admin' \
    --conn-password 'secret' \
    --conn-port '5432' \
    --conn-schema 'mydb'
```

## Variables (biến cấu hình)

```bash
# Set qua CLI
airflow variables set 'data_path' '/data/raw'

# Dùng trong DAG
from airflow.models import Variable
path = Variable.get("data_path")
```

## Airflow CLI Commands

```bash
airflow dags list                    # Liệt kê DAGs
airflow dags trigger my_dag          # Trigger DAG
airflow tasks test my_dag my_task 2024-01-01  # Test 1 task
airflow dags backfill my_dag -s 2024-01-01 -e 2024-01-31  # Backfill
```

---

## 💡 Tips

- Dùng Docker Compose cho local development
- Production nên dùng managed service: **Cloud Composer** (GCP), **MWAA** (AWS)
- Đặt DAG files trong folder `dags/` — Airflow auto-detect
- Không commit passwords — dùng Connections hoặc Secrets Backend
