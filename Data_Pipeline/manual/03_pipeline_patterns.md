# 📖 Pipeline Patterns — Best Practices

## 1. Idempotency — Chạy lại cho kết quả giống nhau

> Pipeline **idempotent** = chạy 1 lần hay 10 lần đều cho cùng kết quả.

```python
# ❌ KHÔNG idempotent (INSERT thêm mỗi lần chạy)
INSERT INTO daily_sales (date, revenue) VALUES ('2024-01-15', 50000);

# ✅ Idempotent (DELETE + INSERT hoặc MERGE)
DELETE FROM daily_sales WHERE date = '2024-01-15';
INSERT INTO daily_sales (date, revenue) VALUES ('2024-01-15', 50000);

# ✅ Hoặc dùng UPSERT
INSERT INTO daily_sales (date, revenue) VALUES ('2024-01-15', 50000)
ON CONFLICT (date) DO UPDATE SET revenue = EXCLUDED.revenue;
```

## 2. Error Handling & Retry

```python
# Trong Airflow
default_args = {
    'retries': 3,
    'retry_delay': timedelta(minutes=5),
    'on_failure_callback': alert_slack,      # Alert khi fail
}

# Trong Python
import time

def fetch_with_retry(url, max_retries=3):
    for attempt in range(max_retries):
        try:
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            if attempt == max_retries - 1:
                raise
            time.sleep(2 ** attempt)    # Exponential backoff
```

## 3. Logging & Monitoring

```python
import logging

logger = logging.getLogger(__name__)

def process_data(df):
    logger.info(f"Input: {len(df)} rows")

    df_clean = df.dropna()
    dropped = len(df) - len(df_clean)
    logger.warning(f"Dropped {dropped} null rows ({dropped/len(df)*100:.1f}%)")

    logger.info(f"Output: {len(df_clean)} rows")
    return df_clean
```

## 4. Data Validation (Quality Check)

```python
def validate(df):
    assert len(df) > 0, "DataFrame is empty!"
    assert df['id'].is_unique, "Duplicate IDs found!"
    assert df['amount'].min() >= 0, "Negative amounts found!"
    assert df['date'].notna().all(), "Null dates found!"

    null_pct = df.isnull().sum() / len(df) * 100
    for col, pct in null_pct.items():
        if pct > 10:
            logger.warning(f"Column '{col}' has {pct:.1f}% nulls")
```

## 5. Incremental Processing (không xử lý lại toàn bộ)

```python
# ❌ Full load mỗi lần (chậm, tốn resource)
SELECT * FROM source_table;

# ✅ Incremental: chỉ lấy data mới
SELECT * FROM source_table
WHERE updated_at > '{{ prev_execution_date }}';
```

## 6. Separation of Concerns

```
extract.py      → Chỉ extract, không transform
transform.py    → Chỉ transform, không load
load.py         → Chỉ load, không business logic
validate.py     → Chỉ validate data quality
```

---

## 💡 Checklist Cho Mỗi Pipeline

- [ ] Idempotent? (chạy lại an toàn?)
- [ ] Có retry + error handling?
- [ ] Có logging đủ chi tiết?
- [ ] Có data validation?
- [ ] Incremental hay full load?
- [ ] Có monitoring/alerting?
- [ ] Có documentation?
