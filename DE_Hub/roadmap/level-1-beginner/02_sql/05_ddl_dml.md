## 5. DDL & DML

### 5.1 CREATE TABLE

```sql
CREATE TABLE customers (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100),
    status          VARCHAR(20) DEFAULT 'active',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Với Foreign Key
CREATE TABLE orders (
    id              SERIAL PRIMARY KEY,
    customer_id     INT NOT NULL REFERENCES customers(id),
    total_amount    DECIMAL(12, 2) NOT NULL,
    status          VARCHAR(20) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Composite index
    CONSTRAINT chk_amount CHECK (total_amount >= 0)
);

-- CREATE TABLE AS — tạo bảng từ query
CREATE TABLE monthly_summary AS
SELECT
    DATE_TRUNC('month', created_at) AS month,
    COUNT(*) AS order_count,
    SUM(total_amount) AS total_revenue
FROM orders
GROUP BY 1;
```

### 5.2 INSERT, UPDATE, DELETE

```sql
-- INSERT
INSERT INTO customers (email, first_name, last_name)
VALUES ('an@test.com', 'An', 'Nguyen');

-- INSERT nhiều rows
INSERT INTO products (name, price, category) VALUES
    ('Laptop', 1200, 'Electronics'),
    ('Book', 15, 'Books'),
    ('Phone', 800, 'Electronics');

-- UPSERT (INSERT ON CONFLICT) — rất hữu ích cho DE
INSERT INTO daily_metrics (date, metric_name, value)
VALUES ('2024-01-15', 'active_users', 1500)
ON CONFLICT (date, metric_name)
DO UPDATE SET value = EXCLUDED.value;

-- UPDATE
UPDATE customers
SET status = 'inactive', updated_at = CURRENT_TIMESTAMP
WHERE last_login < '2023-01-01';

-- DELETE
DELETE FROM logs
WHERE created_at < CURRENT_DATE - INTERVAL '90 days';

-- TRUNCATE — xóa toàn bộ data (nhanh hơn DELETE)
TRUNCATE TABLE staging_orders;
```

### 5.3 Index

```sql
-- B-tree index (mặc định)
CREATE INDEX idx_orders_customer ON orders(customer_id);

-- Composite index
CREATE INDEX idx_orders_status_date ON orders(status, created_at);

-- Partial index — chỉ index subset
CREATE INDEX idx_active_orders ON orders(created_at)
WHERE status = 'active';

-- Xem execution plan
EXPLAIN ANALYZE
SELECT * FROM orders
WHERE customer_id = 123
  AND status = 'completed';
```

---
