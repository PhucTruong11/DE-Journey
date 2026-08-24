# 📊 Observability, Reliability & FinOps

> Level: **Expert** | Prerequisites: Cloud, Docker/K8s, Airflow

---

## 📌 "You can't improve what you can't measure"

Ở production, biết pipeline đang chạy đúng hay không là **critical**. Observability không chỉ là monitoring — đó là khả năng trả lời "tại sao hệ thống lại hành xử như vậy?" dựa trên dữ liệu.

---

## 1. The Three Pillars of Observability

```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│    Metrics   │  │     Logs     │  │    Traces    │
│              │  │              │  │              │
│ Time-series  │  │  Structured  │  │  Request     │
│ aggregated   │  │  events,     │  │  flow across │
│ data         │  │  errors      │  │  services    │
│              │  │              │  │              │
│ Prometheus   │  │ Elasticsearch│  │  Jaeger      │
│ Grafana      │  │ Loki         │  │  OpenTelemetry│
└──────────────┘  └──────────────┘  └──────────────┘
```

---

## 2. SLA / SLO / SLI

### Định nghĩa

| Khái niệm | Định nghĩa | Ví dụ |
|---|---|---|
| **SLA** (Agreement) | Hợp đồng với khách hàng | "Data sẽ fresh trong vòng 1 giờ" |
| **SLO** (Objective) | Target nội bộ (nghiêm hơn SLA) | "Data fresh trong 45 phút" |
| **SLI** (Indicator) | Metric đo thực tế | `max(current_time - max(event_timestamp))` |

### Error Budget

```
SLO = 99.9% freshness (data updated mỗi giờ)
Allowed downtime/month = 0.1% × 43,800 min = 43.8 phút/tháng

Nếu tháng này pipeline failed 40 phút → còn 3.8 phút error budget
→ Không nên deploy changes rủi ro cao khi gần hết budget
```

### Airflow Pipeline SLO Monitoring

```python
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.utils.dates import days_ago
from datetime import timedelta

def check_data_freshness(**context):
    """Kiểm tra freshness SLO — data phải được update trong 60 phút qua"""
    import psycopg2
    from datetime import datetime, timezone

    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    cur = conn.cursor()
    cur.execute("SELECT MAX(updated_at) FROM fact_orders")
    last_update = cur.fetchone()[0]

    lag_minutes = (datetime.now(timezone.utc) - last_update).total_seconds() / 60

    if lag_minutes > 60:
        raise ValueError(f"DATA FRESHNESS SLO VIOLATION: {lag_minutes:.1f} min lag (SLO: 60 min)")

    # Push metric to Prometheus/Datadog
    print(f"Data lag: {lag_minutes:.1f} minutes ✅")

with DAG(
    "slo_monitoring",
    schedule_interval="*/15 * * * *",  # Check every 15 minutes
    default_args={"retries": 0},       # No retries — alert immediately
    dagrun_timeout=timedelta(minutes=5),
) as dag:
    check_freshness = PythonOperator(
        task_id="check_data_freshness",
        python_callable=check_data_freshness,
    )
```

---

## 3. Data Pipeline Monitoring

### Prometheus + Grafana Stack

```yaml
# docker-compose.yml
services:
  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
    ports:
      - "9090:9090"

  grafana:
    image: grafana/grafana:latest
    environment:
      GF_SECURITY_ADMIN_PASSWORD: admin
    ports:
      - "3000:3000"
```

```yaml
# prometheus.yml
scrape_configs:
  - job_name: airflow
    static_configs:
      - targets: ['airflow-webserver:8080']
    metrics_path: /metrics

  - job_name: spark
    static_configs:
      - targets: ['spark-master:4040']
```

### Custom Metrics với Python

```python
from prometheus_client import Counter, Gauge, Histogram, start_http_server
import time

# Metrics
pipeline_runs_total = Counter('pipeline_runs_total', 'Total pipeline runs', ['pipeline', 'status'])
pipeline_duration = Histogram('pipeline_duration_seconds', 'Pipeline duration', ['pipeline'])
data_freshness_minutes = Gauge('data_freshness_minutes', 'Data lag in minutes', ['table'])
rows_processed = Counter('rows_processed_total', 'Rows processed', ['pipeline', 'table'])

# Sử dụng
def run_pipeline(name):
    start = time.time()
    try:
        # ... pipeline logic ...
        rows_processed.labels(pipeline=name, table="fact_sales").inc(row_count)
        pipeline_runs_total.labels(pipeline=name, status="success").inc()
    except Exception as e:
        pipeline_runs_total.labels(pipeline=name, status="failure").inc()
        raise
    finally:
        pipeline_duration.labels(pipeline=name).observe(time.time() - start)

# Expose metrics
start_http_server(8000)  # Prometheus scrapes từ :8000/metrics
```

### Grafana Dashboard — Key Panels cho Data Pipelines

```
┌────────────────────────┬────────────────────────┐
│   Pipeline Success     │   Data Freshness Lag   │
│   Rate (24h)           │   by Table             │
│   ████████ 98.5%       │   orders: 12 min       │
│                        │   users: 8 min         │
├────────────────────────┼────────────────────────┤
│   Rows Processed/hour  │   Error Rate by DAG    │
│   [line chart]         │   [bar chart]          │
│                        │                        │
├────────────────────────┼────────────────────────┤
│   P50/P95/P99 Duration │   Active Alerts        │
│   [histogram]          │   🔴 2 Critical        │
│                        │   🟡 5 Warning         │
└────────────────────────┴────────────────────────┘
```

---

## 4. Data Observability Platforms

### Elementary (dbt-native, Open Source)

```yaml
# packages.yml trong dbt project
packages:
  - package: elementary-data/elementary
    version: 0.10.0
```

```sql
-- Tự động monitor anomalies trong dbt models
{{ config(
  meta={
    "elementary": {
      "timestamp_column": "created_at"
    }
  }
) }}

SELECT ...

-- Elementary tự động detect:
-- • Schema changes
-- • Volume anomalies (số rows giảm đột ngột)
-- • Freshness violations
-- • Null rate changes
-- • Distribution shifts
```

### Monte Carlo (Commercial)

- **Automated anomaly detection** cho toàn bộ data assets
- **Data lineage** tracking tự động
- **Slack/PagerDuty** integration
- Phù hợp cho enterprise với scale lớn

---

## 5. Incident Management

### Runbook Template

```markdown
## Incident: [DAG_NAME] Pipeline Failed

### Symptoms
- Airflow DAG failed tại task: [TASK_NAME]
- Error: [ERROR_MESSAGE]
- Impact: [Các dashboard/reports bị ảnh hưởng]

### Triage Steps
1. Check Airflow logs: `airflow tasks logs [dag_id] [task_id] [execution_date]`
2. Check source data: `SELECT MAX(created_at) FROM source_table`
3. Check resource usage: Spark UI hoặc cloud console

### Common Causes & Fixes
| Cause | Fix |
|---|---|
| Source table not updated | Liên hệ upstream team |
| Out of memory | Tăng `spark.executor.memory` |
| Schema change | Update dbt model schema |
| Network timeout | Retry hoặc tăng timeout config |

### Rollback Procedure
1. [Bước rollback cụ thể]

### Post-mortem Template
- Timeline of events
- Root cause
- Impact assessment
- Action items
```

---

## 6. FinOps — Cloud Cost Management

### Nguyên tắc FinOps cho Data Engineering

**Visibility — Optimization — Operation**

```
Công thức chi phí:
Total Cost = Compute + Storage + Network + Licensing

Data Engineering workloads:
├── BigQuery: charged per TB scanned (không phải per query)
│   → Dùng partitioning, clustering, column pruning
├── Snowflake: charged per Credit (compute time)
│   → Suspend warehouse khi không dùng, right-size
├── Spark on EMR/Dataproc: charged per instance-hour
│   → Spot/Preemptible instances (60-90% cheaper)
└── S3/GCS: charged per GB stored + requests
    → Lifecycle policies, compression, columnar formats
```

### BigQuery Cost Optimization

```sql
-- ❌ Full table scan: cost nhiều
SELECT * FROM `project.dataset.events`
WHERE DATE(timestamp) = '2024-01-15'

-- ✅ Partition pruning: cost ít hơn nhiều
-- (nếu table partitioned theo timestamp)
SELECT user_id, event_type
FROM `project.dataset.events`
WHERE DATE(timestamp) = '2024-01-15'  -- Scan 1/365 data
  AND event_type = 'purchase'

-- Check trước khi chạy (dry run)
bq query --dry_run --use_legacy_sql=false "SELECT ..."
-- → "Query successfully validated. Assuming the tables are not modified,
--    running this query will process X bytes of data."
```

### Tagging Strategy cho Cost Allocation

```python
# Airflow: tag mọi pipeline với team và project
from airflow import DAG

with DAG(
    dag_id="sales_etl",
    tags=["team:data-engineering", "project:sales", "env:production", "cost-center:DE-001"],
) as dag:
    pass

# Terraform: tag cloud resources
resource "aws_emr_cluster" "spark_cluster" {
  tags = {
    Team        = "data-engineering"
    Project     = "sales-pipeline"
    Environment = "production"
    CostCenter  = "DE-001"
  }
}
```

### FinOps Dashboard — Key Metrics

| Metric | Target | Alert if |
|---|---|---|
| Cost per TB processed | < $5 | > $10 |
| Idle compute time | < 10% | > 30% |
| Storage without access 90d | 0% | > 5% |
| Spot instance utilization | > 70% | < 50% |

---

## ✅ Checklist

- [ ] Phân biệt SLA, SLO, SLI — tính Error Budget
- [ ] Setup Prometheus + Grafana cho pipeline monitoring
- [ ] Implement custom metrics trong Python pipeline
- [ ] Configure Elementary hoặc data observability tool
- [ ] Tạo Runbook cho ít nhất 1 common incident
- [ ] Phân tích và tối ưu BigQuery/Snowflake cost
- [ ] Implement tagging strategy cho cloud resources
- [ ] Setup cost alerts trên cloud provider
