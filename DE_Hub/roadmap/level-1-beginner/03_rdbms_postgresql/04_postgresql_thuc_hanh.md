## 4. PostgreSQL — Thực hành

### 4.1 Cài đặt

```bash
# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib

# macOS
brew install postgresql@16

# Windows — tải installer từ postgresql.org
# Hoặc dùng Docker (khuyên dùng):
docker run -d \
  --name postgres \
  -e POSTGRES_PASSWORD=mysecret \
  -p 5432:5432 \
  -v pgdata:/var/lib/postgresql/data \
  postgres:16
```

### 4.2 Quản lý cơ bản

```sql
-- Tạo database
CREATE DATABASE ecommerce;

-- Tạo schema
CREATE SCHEMA staging;
CREATE SCHEMA analytics;

-- Tạo user
CREATE USER data_engineer WITH PASSWORD 'secure_pass';
GRANT ALL PRIVILEGES ON DATABASE ecommerce TO data_engineer;
GRANT USAGE ON SCHEMA analytics TO data_engineer;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics TO data_engineer;

-- Xem thông tin
\l              -- list databases
\dt             -- list tables
\d+ table_name  -- describe table
\dn             -- list schemas
```

### 4.3 PostgreSQL-specific Features

```sql
-- JSONB operations
SELECT
    data->>'name' AS name,           -- text extraction
    data->'address'->>'city' AS city, -- nested extraction
    jsonb_array_length(data->'items') AS item_count
FROM orders
WHERE data @> '{"status": "active"}'  -- contains
  AND data ? 'email';                  -- key exists

-- Array operations
SELECT * FROM products
WHERE tags @> ARRAY['electronics']     -- contains
  AND ARRAY_LENGTH(tags, 1) > 2;

-- COPY — bulk data loading (rất nhanh)
COPY customers FROM '/data/customers.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',');

COPY (SELECT * FROM analytics.summary)
TO '/export/summary.csv'
WITH (FORMAT csv, HEADER true);

-- Table partitioning
CREATE TABLE events (
    id          BIGSERIAL,
    event_date  DATE NOT NULL,
    event_type  VARCHAR(50),
    data        JSONB
) PARTITION BY RANGE (event_date);

CREATE TABLE events_2024_q1 PARTITION OF events
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
```

### 4.4 GUI Tools

| Tool | Đặc điểm | Giá |
|---|---|---|
| **pgAdmin** | Official PostgreSQL tool | Free |
| **DBeaver** | Multi-database, powerful | Free (Community) |
| **DataGrip** | JetBrains, best UX | Paid (free cho student) |
| **TablePlus** | Lightweight, beautiful | Freemium |

---
