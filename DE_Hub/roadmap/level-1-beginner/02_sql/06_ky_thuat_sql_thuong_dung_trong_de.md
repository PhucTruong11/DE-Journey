## 6. Kỹ thuật SQL thường dùng trong DE

### 6.1 Date/Time Operations

```sql
-- Truncate date
SELECT DATE_TRUNC('month', created_at) AS month FROM orders;
SELECT DATE_TRUNC('week', created_at) AS week FROM orders;

-- Extract parts
SELECT
    EXTRACT(YEAR FROM created_at) AS year,
    EXTRACT(MONTH FROM created_at) AS month,
    EXTRACT(DOW FROM created_at) AS day_of_week  -- 0=Sunday
FROM orders;

-- Date arithmetic
SELECT
    CURRENT_DATE - INTERVAL '30 days' AS thirty_days_ago,
    created_at + INTERVAL '1 hour' AS plus_one_hour,
    AGE(CURRENT_DATE, hire_date) AS tenure
FROM employees;

-- Generate date series (PostgreSQL)
SELECT generate_series(
    '2024-01-01'::date,
    '2024-12-31'::date,
    '1 day'::interval
)::date AS date;
```

### 6.2 String Operations

```sql
SELECT
    LOWER(email) AS email_lower,
    UPPER(name) AS name_upper,
    TRIM(name) AS name_trimmed,
    CONCAT(first_name, ' ', last_name) AS full_name,
    LEFT(phone, 3) AS area_code,
    SUBSTRING(email FROM '@(.+)$') AS domain,  -- regex
    REPLACE(url, 'http://', 'https://') AS secure_url,
    SPLIT_PART(full_name, ' ', 1) AS first_name,
    LENGTH(description) AS desc_length
FROM users;
```

### 6.3 CASE WHEN

```sql
SELECT
    order_id,
    total_amount,
    CASE
        WHEN total_amount >= 1000 THEN 'VIP'
        WHEN total_amount >= 500 THEN 'Premium'
        WHEN total_amount >= 100 THEN 'Standard'
        ELSE 'Basic'
    END AS tier,
    -- Conditional aggregation
    COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_count,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled_count
FROM orders
GROUP BY order_id, total_amount;
```

### 6.4 COALESCE & NULLIF

```sql
-- COALESCE — lấy giá trị non-null đầu tiên
SELECT COALESCE(phone, email, 'N/A') AS contact FROM customers;

-- NULLIF — trả về NULL nếu 2 giá trị bằng nhau (tránh division by zero)
SELECT
    revenue / NULLIF(cost, 0) AS roi
FROM financials;
```

### 6.5 Temporary Tables & MERGE

```sql
-- Temp table
CREATE TEMPORARY TABLE tmp_active_users AS
SELECT * FROM users WHERE status = 'active';

-- MERGE (UPSERT pattern) — PostgreSQL 15+
MERGE INTO dim_customers target
USING staging_customers source
ON target.customer_id = source.customer_id
WHEN MATCHED THEN
    UPDATE SET
        name = source.name,
        email = source.email,
        updated_at = CURRENT_TIMESTAMP
WHEN NOT MATCHED THEN
    INSERT (customer_id, name, email, created_at)
    VALUES (source.customer_id, source.name, source.email, CURRENT_TIMESTAMP);
```

---
