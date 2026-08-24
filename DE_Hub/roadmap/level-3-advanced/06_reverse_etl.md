# 🔄 Reverse ETL

> Level: **Advanced** | Thời gian gợi ý: **1 tuần** | Prerequisites: Data Warehouse, ETL Pipeline

---

## 📌 Reverse ETL là gì?

```
ETL truyền thống:
  Operational Systems (CRM, ERP, App) ──→ Data Warehouse/Lake

Reverse ETL:
  Data Warehouse/Lake ──→ Operational Systems (CRM, ERP, Ads, Email...)
```

**Reverse ETL** đưa dữ liệu **từ** Data Warehouse/Lake **ngược trở lại** các công cụ operational — đảm bảo mọi team trong tổ chức có thể dùng dữ liệu đã được phân tích và làm giàu trong pipeline.

---

## 1. Tại sao cần Reverse ETL?

### Vấn đề thực tế

```
Tình huống phổ biến:

Data Team:  "Chúng tôi đã phân tích được 10,000 khách hàng có nguy cơ churn cao
             với độ chính xác 95%, dữ liệu trong BigQuery!"

Sales Team: "Tuyệt! Nhưng chúng tôi làm việc trong Salesforce, không vào được BigQuery..."
```

### Reverse ETL giải quyết bài toán này

```
BigQuery (churn_prediction table)
    ↓ [Reverse ETL]
Salesforce → Sales team thấy "Churn Risk: HIGH" trực tiếp trong CRM
HubSpot → Marketing team tự động gửi email retention campaign
Google Ads → Loại bỏ high-value customers khỏi remarketing campaigns
Zendesk → Support team thấy context churn risk khi khách gọi
```

---

## 2. ETL vs Reverse ETL vs ELT

```
         ┌──────────────────────────────────────────────────┐
         │                                                  │
  SaaS   │  ETL/ELT   ─────────────────────►  Data Warehouse│
  Apps   │                                                  │
  DBs    │  Reverse ETL  ◄─────────────────────            │
         │                                                  │
         └──────────────────────────────────────────────────┘

ETL (Extract, Transform, Load):
  Nguồn → Transform → Data Warehouse (data tập trung, làm sạch)

ELT (Extract, Load, Transform):
  Nguồn → Data Warehouse → Transform trong warehouse

Reverse ETL:
  Data Warehouse → Transform (nếu cần) → Operational Tools
```

---

## 3. Use Cases phổ biến

### 3.1 Customer Personalization

```sql
-- BigQuery: Bảng phân tích customer segments
SELECT
    customer_id,
    customer_segment,     -- 'VIP', 'Regular', 'At-Risk'
    predicted_ltv,        -- Predicted Lifetime Value
    churn_probability,    -- 0.0 - 1.0
    recommended_products, -- JSON array
    last_purchase_date
FROM ml.customer_analytics
WHERE updated_date = CURRENT_DATE;
```

→ **Reverse ETL** đẩy data này vào Salesforce, HubSpot, Intercom...

### 3.2 Sales Intelligence

```sql
-- Làm giàu lead data trong CRM
SELECT
    company_domain,
    company_size_estimate,
    product_usage_score,
    trial_conversion_probability,
    best_contact_time
FROM analytics.lead_scoring
WHERE score > 70;
```

### 3.3 Marketing Audience Sync

```sql
-- Sync audiences sang Facebook/Google Ads
SELECT email, phone
FROM mart.high_value_customers
WHERE predicted_ltv > 500
  AND last_purchase_days < 90;
```

---

## 4. Công cụ Reverse ETL

### 4.1 Census

```yaml
# Census Sync Configuration (YAML-like)
sync:
  name: "High Churn Risk to Salesforce"
  source:
    warehouse: bigquery
    model: |
      SELECT
        customer_id AS external_id,
        churn_probability,
        customer_segment,
        CASE WHEN churn_probability > 0.7 THEN 'HIGH'
             WHEN churn_probability > 0.4 THEN 'MEDIUM'
             ELSE 'LOW' END AS churn_risk_label
      FROM ml.customer_analytics
      WHERE updated_date = CURRENT_DATE

  destination:
    type: salesforce
    object: Contact
    identifier: external_id  # Match với Salesforce Contact ID

  field_mappings:
    - source: churn_probability
      destination: Churn_Probability__c
    - source: customer_segment
      destination: Customer_Segment__c
    - source: churn_risk_label
      destination: Churn_Risk__c

  schedule: "0 6 * * *"  # Chạy mỗi ngày lúc 6am
```

### 4.2 Hightouch (tương tự Census)

Hightouch dùng cách tiếp cận **"Model-first"** — bạn định nghĩa SQL model trong Hightouch UI, sau đó chọn destination.

### 4.3 Segment (Customer Data Platform)

Segment là CDP (Customer Data Platform) — quản lý customer data tập trung và phân phối đến mọi tool.

```javascript
// Gửi event từ app → Segment → Tự động phân phối đến warehouse + tools
analytics.track('Purchase Completed', {
  orderId: '12345',
  revenue: 89.99,
  products: ['SKU-001', 'SKU-002']
});
// Segment tự động gửi event này đến: BigQuery, Salesforce, HubSpot, Mixpanel...
```

---

## 5. Tự build Reverse ETL với Python + Airflow

Nếu chưa có budget cho Census/Hightouch, bạn có thể tự build:

```python
# dags/reverse_etl_churn_to_salesforce.py
from airflow import DAG
from airflow.operators.python import PythonOperator
from google.cloud import bigquery
from simple_salesforce import Salesforce
import pandas as pd
from datetime import datetime, timedelta

def extract_churn_data() -> list[dict]:
    """Extract high-risk customers từ BigQuery."""
    client = bigquery.Client()
    query = """
        SELECT
            customer_id,
            churn_probability,
            customer_segment,
            CASE
                WHEN churn_probability > 0.7 THEN 'HIGH'
                WHEN churn_probability > 0.4 THEN 'MEDIUM'
                ELSE 'LOW'
            END AS churn_risk
        FROM `project.ml.customer_analytics`
        WHERE DATE(updated_at) = CURRENT_DATE()
          AND churn_probability > 0.4
    """
    df = client.query(query).to_dataframe()
    return df.to_dict(orient='records')


def load_to_salesforce(records: list[dict]) -> None:
    """Upsert churn data vào Salesforce Contacts."""
    sf = Salesforce(
        username='de-service@company.com',
        password=get_secret('salesforce/password'),
        security_token=get_secret('salesforce/token'),
    )

    # Batch upsert (tối đa 200 records/call)
    batch_size = 200
    for i in range(0, len(records), batch_size):
        batch = records[i:i + batch_size]

        sf_records = [
            {
                "Customer_ID__c": r["customer_id"],          # External ID
                "Churn_Probability__c": r["churn_probability"],
                "Churn_Risk__c": r["churn_risk"],
                "Customer_Segment__c": r["customer_segment"],
                "Last_ML_Update__c": datetime.utcnow().isoformat()
            }
            for r in batch
        ]

        result = sf.bulk.Contact.upsert(sf_records, "Customer_ID__c")

        failures = [r for r in result if not r["success"]]
        if failures:
            raise Exception(f"Salesforce upsert failures: {failures}")

    print(f"Successfully synced {len(records)} records to Salesforce")


with DAG(
    dag_id="reverse_etl_churn_to_salesforce",
    schedule_interval="0 6 * * *",
    start_date=datetime(2024, 1, 1),
    catchup=False,
    tags=["reverse-etl", "salesforce", "ml"]
) as dag:

    extract = PythonOperator(
        task_id="extract_churn_data",
        python_callable=extract_churn_data,
    )

    load = PythonOperator(
        task_id="load_to_salesforce",
        python_callable=load_to_salesforce,
        op_kwargs={"records": "{{ ti.xcom_pull(task_ids='extract_churn_data') }}"},
    )

    extract >> load
```

---

## 6. Reverse ETL vs API vs Webhook — Khi nào dùng gì?

| Cách | Mô tả | Khi dùng |
|---|---|---|
| **Reverse ETL** | Batch sync từ DWH → tools | Daily/hourly sync, bulk data |
| **API Push** | Pipeline gọi API của destination | Real-time, event-driven |
| **Webhook** | Destination kéo data khi cần | On-demand, lightweight |
| **CDC** | Sync mọi change ngay lập tức | Near real-time, database-to-database |

---

## 7. Best Practices

### Idempotency

```python
# Luôn dùng UPSERT, không INSERT thuần
# → Chạy lại không tạo duplicate

# Salesforce: dùng External ID để upsert
# HubSpot: dùng email làm unique identifier
# Google Ads: customer_match dùng hashed email
```

### Data Freshness

```python
# Thêm metadata vào mỗi record được sync
{
    "synced_at": "2024-01-15T06:00:00Z",
    "source": "bigquery/ml.customer_analytics",
    "pipeline_run_id": "dag_run_2024_01_15_060000"
}
```

### Error Handling & Alerting

```python
def load_with_retry(records, max_retries=3):
    for attempt in range(max_retries):
        try:
            return sync_to_destination(records)
        except RateLimitError:
            wait_time = 2 ** attempt * 60  # Exponential backoff
            time.sleep(wait_time)
        except DestinationError as e:
            log_failed_records(records, e)
            send_alert(f"Reverse ETL failed: {e}")
            raise
```

---

## ✅ Checklist

- [ ] Hiểu Reverse ETL là gì và tại sao cần
- [ ] Phân biệt được ETL vs ELT vs Reverse ETL
- [ ] Biết ít nhất 2 use case thực tế của Reverse ETL
- [ ] Hiểu các công cụ: Census, Hightouch, Segment
- [ ] Tự build được Reverse ETL đơn giản với Python + Airflow
- [ ] Hiểu khi nào dùng Reverse ETL vs API push vs CDC
- [ ] Áp dụng idempotency để tránh duplicate
