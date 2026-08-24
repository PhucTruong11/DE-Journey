# ✅ Data Quality & Testing

> Level: **Intermediate** | Thời gian gợi ý: **1–2 tuần**

---

## 📌 Tại sao Data Quality quan trọng?

- **"Garbage in, garbage out"** — data xấu → quyết định sai
- Data quality issues phát hiện muộn → cost sửa chữa cao gấp 10-100x
- DE chịu trách nhiệm đảm bảo data reliable trước khi đến tay analysts/ML

---

## 1. Các chiều của Data Quality

| Dimension | Mô tả | Check |
|---|---|---|
| **Completeness** | Không thiếu data | NULL count, row count |
| **Uniqueness** | Không trùng lặp | Duplicate check trên PK |
| **Validity** | Data hợp lệ theo rules | Email format, range check |
| **Accuracy** | Data đúng thực tế | Cross-reference với source |
| **Consistency** | Nhất quán giữa systems | Sum check, cross-system validation |
| **Timeliness** | Data đến đúng thời hạn | Freshness check, SLA monitoring |

---

## 2. Data Quality Checks trong SQL

```sql
-- Row count check
SELECT COUNT(*) AS row_count FROM staging.orders
WHERE load_date = CURRENT_DATE;
-- Alert nếu row_count = 0 hoặc giảm > 20% so với hôm qua

-- Null check
SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE customer_id IS NULL) AS null_customer,
    COUNT(*) FILTER (WHERE amount IS NULL) AS null_amount,
    ROUND(
        COUNT(*) FILTER (WHERE customer_id IS NULL) * 100.0 / COUNT(*), 2
    ) AS null_pct
FROM staging.orders;

-- Duplicate check
SELECT customer_id, COUNT(*)
FROM dim_customers
WHERE is_current = TRUE
GROUP BY customer_id
HAVING COUNT(*) > 1;

-- Range / validity check
SELECT COUNT(*) AS invalid_amounts
FROM fact_sales
WHERE total_amount < 0 OR total_amount > 1000000;

-- Freshness check
SELECT MAX(updated_at) AS last_update,
    EXTRACT(HOUR FROM CURRENT_TIMESTAMP - MAX(updated_at)) AS hours_since_update
FROM fact_sales;
-- Alert nếu > 24 hours
```

---

## 3. Great Expectations

Framework phổ biến nhất cho data validation tự động.

```python
import great_expectations as gx

# Tạo context
context = gx.get_context()

# Tạo expectations
validator = context.sources.pandas_default.read_csv("data/orders.csv")

# Expect no nulls
validator.expect_column_values_to_not_be_null("customer_id")

# Expect unique
validator.expect_column_values_to_be_unique("order_id")

# Expect range
validator.expect_column_values_to_be_between(
    "total_amount", min_value=0, max_value=1000000
)

# Expect set membership
validator.expect_column_values_to_be_in_set(
    "status", ["pending", "completed", "cancelled"]
)

# Expect row count
validator.expect_table_row_count_to_be_between(1000, 100000)

# Expect column to match regex
validator.expect_column_values_to_match_regex(
    "email", r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
)

# Run validation
results = validator.validate()
if not results.success:
    raise DataQualityError(f"Validation failed: {results}")
```

---

## 4. Testing Pipeline

### Unit Tests (pytest)

```python
# tests/test_transform.py
import pytest
from pipeline.transform import clean_email, calculate_revenue

def test_clean_email():
    assert clean_email("  AN@Test.COM  ") == "an@test.com"
    assert clean_email(None) is None

def test_clean_email_invalid():
    with pytest.raises(ValueError):
        clean_email("not-an-email")

def test_calculate_revenue():
    orders = [
        {"quantity": 2, "price": 10.0},
        {"quantity": 1, "price": 25.0},
    ]
    assert calculate_revenue(orders) == 45.0

def test_calculate_revenue_empty():
    assert calculate_revenue([]) == 0.0

@pytest.fixture
def sample_df():
    return pd.DataFrame({
        "id": [1, 2, 3],
        "email": ["a@b.com", "c@d.com", None],
        "amount": [100, 200, 300]
    })

def test_transform_pipeline(sample_df):
    result = transform(sample_df)
    assert len(result) == 2  # NULL email filtered out
    assert result["amount"].sum() == 300
```

### Integration Tests

```python
# tests/test_integration.py
import pytest
from testcontainers.postgres import PostgresContainer

@pytest.fixture(scope="module")
def postgres():
    """Spin up real Postgres container for testing."""
    with PostgresContainer("postgres:16") as pg:
        yield pg

def test_load_to_database(postgres):
    engine = create_engine(postgres.get_connection_url())
    load_data(engine, test_data)

    result = pd.read_sql("SELECT COUNT(*) as cnt FROM orders", engine)
    assert result["cnt"][0] == len(test_data)
```

### End-to-End Testing

```python
# tests/test_e2e.py
# Chạy toàn bộ DAG/pipeline thật với data thật (hoặc data test)

def test_full_pipeline_e2e():
    """Test toàn bộ pipeline từ raw → mart."""
    # 1. Inject test data vào staging
    inject_test_orders(count=100, source="test")

    # 2. Chạy pipeline
    run_pipeline(dag_id="daily_orders_etl", execution_date="2024-01-15")

    # 3. Verify output trong mart
    result = query_mart("SELECT COUNT(*) FROM mart.fct_orders WHERE source='test'")
    assert result == 100

    # 4. Verify data quality
    assert no_nulls_in_key_columns("mart.fct_orders")
    assert no_duplicates("mart.fct_orders", key="order_id")

    # 5. Cleanup
    cleanup_test_data(source="test")
```

### Load Testing

```python
# Dùng Locust để test performance pipeline dưới tải lớn
# locustfile.py
from locust import HttpUser, task, between

class DataAPIUser(HttpUser):
    wait_time = between(0.1, 0.5)

    @task
    def query_dashboard_endpoint(self):
        """Simulate 1000 concurrent BI users query."""
        self.client.get(
            "/api/v1/dashboard/revenue",
            params={"date": "2024-01-15", "region": "VN"}
        )

    @task(3)  # 3x more frequent
    def query_customer_profile(self):
        self.client.get("/api/v1/customer/profile/12345")
```

```bash
# Chạy load test: 100 users, tăng dần 10 users/giây
locust -f locustfile.py --headless -u 100 -r 10 --run-time 5m \
    --host http://localhost:8080

# Kiểm tra: p95 latency < 500ms, error rate < 0.1%
```

### Smoke Testing

```python
# tests/test_smoke.py — chạy ngay sau deploy để verify không có critical failures
import pytest
import requests

BASE_URL = "http://pipeline-api:8080"

def test_health_check():
    """Service still running?"""
    r = requests.get(f"{BASE_URL}/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"

def test_latest_partition_exists():
    """Data pipeline đã chạy hôm nay chưa?"""
    from google.cloud import bigquery
    client = bigquery.Client()
    result = client.query("""
        SELECT COUNT(*) as cnt
        FROM mart.fct_orders
        WHERE DATE(loaded_at) = CURRENT_DATE()
    """).to_dataframe()
    assert result["cnt"][0] > 0, "No data loaded today!"

def test_row_count_not_dropped_drastically():
    """Row count không giảm đột ngột (>50%) so với hôm qua?"""
    yesterday_count = get_row_count("2024-01-14")
    today_count = get_row_count("2024-01-15")
    assert today_count > yesterday_count * 0.5, "Suspiciously low row count!"
```

### A/B Testing cho Pipeline

```python
# So sánh 2 phiên bản pipeline — cái nào tốt hơn về performance/quality?

def ab_test_pipeline_versions():
    """So sánh pipeline v1 vs v2 trên cùng data."""
    test_data = load_sample_data(n=10000)

    # Chạy cả 2 phiên bản
    result_v1 = run_pipeline_v1(test_data)
    result_v2 = run_pipeline_v2(test_data)

    # So sánh kết quả
    metrics = {
        "v1_runtime_seconds": result_v1.duration,
        "v2_runtime_seconds": result_v2.duration,
        "v1_row_count": len(result_v1.output),
        "v2_row_count": len(result_v2.output),
        "v1_null_rate": result_v1.output.isnull().mean().mean(),
        "v2_null_rate": result_v2.output.isnull().mean().mean(),
        "speedup": result_v1.duration / result_v2.duration
    }

    print(f"V2 is {metrics['speedup']:.1f}x faster than V1")
    assert result_v1.output.equals(result_v2.output), "Outputs differ!"
    return metrics
```

### dbt Tests

```yaml
# schema.yml
models:
  - name: fct_daily_sales
    columns:
      - name: sale_date
        tests:
          - not_null
          - unique
      - name: total_revenue
        tests:
          - not_null
          - dbt_utils.accepted_range:
              min_value: 0
    tests:
      - dbt_utils.recency:
          datepart: day
          field: sale_date
          interval: 1
```

```bash
dbt test              # Chạy tất cả tests
dbt test --select fct_daily_sales  # Test 1 model
```

---

## 5. Data Contracts

```yaml
# contracts/orders_contract.yaml
name: orders
version: 2.0
owner: data-team
sla:
  freshness: 1h
  completeness: 99.5%

schema:
  - name: order_id
    type: INTEGER
    required: true
    unique: true
  - name: customer_id
    type: INTEGER
    required: true
  - name: total_amount
    type: DECIMAL(12,2)
    required: true
    constraints:
      - min: 0
  - name: status
    type: STRING
    required: true
    allowed_values: [pending, completed, cancelled]
  - name: created_at
    type: TIMESTAMP
    required: true
```

---

## 6. Monitoring & Alerting

```python
# Tích hợp vào Airflow DAG
def data_quality_check(**context):
    """Run DQ checks after loading data."""
    checks = {
        "row_count": check_row_count(min_rows=1000),
        "null_check": check_nulls(columns=["customer_id", "amount"]),
        "duplicate_check": check_duplicates(key="order_id"),
        "freshness": check_freshness(max_hours=2),
    }

    failures = {k: v for k, v in checks.items() if not v["passed"]}

    if failures:
        send_alert(
            channel="#data-alerts",
            message=f"DQ Check Failed: {failures}"
        )
        raise DataQualityError(f"Failed checks: {list(failures.keys())}")
```

---

## ✅ Checklist

- [ ] Hiểu 6 dimensions of data quality
- [ ] Viết SQL data quality checks
- [ ] Sử dụng Great Expectations cơ bản
- [ ] Viết **Unit tests** cho transform functions (pytest)
- [ ] Viết **Integration tests** với test containers
- [ ] Viết **End-to-End tests** cho toàn bộ pipeline
- [ ] Hiểu cách **Load test** pipeline với Locust
- [ ] Setup **Smoke tests** chạy sau mỗi deploy
- [ ] Biết cách thực hiện **A/B test** 2 phiên bản pipeline
- [ ] Biết dbt tests
- [ ] Hiểu data contracts
- [ ] Setup alerting cho DQ failures
