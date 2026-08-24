# 🔍 Advanced SQL & Data Governance

> Level: **Advanced** | Thời gian gợi ý: **2–3 tuần**

---

## Phần 1: Query Optimization

### 1.1 EXPLAIN ANALYZE

```sql
EXPLAIN ANALYZE
SELECT c.name, COUNT(o.id) AS order_count, SUM(o.amount) AS total
FROM customers c
JOIN orders o ON c.id = o.customer_id
WHERE o.created_at >= '2024-01-01'
GROUP BY c.name
ORDER BY total DESC
LIMIT 10;

-- Đọc output:
-- Seq Scan       → Full table scan (chậm trên bảng lớn)
-- Index Scan     → Dùng index (nhanh)
-- Hash Join      → Join bằng hash table
-- Nested Loop    → Loop qua từng row (chậm nếu bảng lớn)
-- Sort           → Sorting (tốn memory)
-- Actual time    → Thời gian thực tế (ms)
-- Rows           → Số rows xử lý
```

### 1.2 Index Strategies

```sql
-- B-tree (default) — phổ biến nhất
CREATE INDEX idx_orders_date ON orders(created_at);

-- Composite index — thứ tự columns quan trọng!
CREATE INDEX idx_orders_status_date ON orders(status, created_at);
-- Query: WHERE status = 'active' AND created_at > '...' ✅
-- Query: WHERE created_at > '...' ❌ (status phải đứng trước)

-- Partial index — index subset dữ liệu
CREATE INDEX idx_active_orders ON orders(customer_id)
WHERE status = 'active';
-- Nhỏ hơn full index, nhanh hơn cho specific queries

-- Expression index
CREATE INDEX idx_email_lower ON users(LOWER(email));

-- GIN index — cho JSONB, arrays, full-text
CREATE INDEX idx_data_gin ON events USING GIN(metadata);

-- BRIN index — cho time-series data (sequential)
CREATE INDEX idx_events_time ON events USING BRIN(event_time);
-- Rất nhỏ, hiệu quả cho naturally ordered data
```

### 1.3 Table Partitioning

```sql
-- Range partitioning (phổ biến nhất)
CREATE TABLE events (
    id          BIGSERIAL,
    event_time  TIMESTAMPTZ NOT NULL,
    event_type  VARCHAR(50),
    data        JSONB
) PARTITION BY RANGE (event_time);

-- Tạo partitions
CREATE TABLE events_2024_q1 PARTITION OF events
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
CREATE TABLE events_2024_q2 PARTITION OF events
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');

-- Auto-create partitions (pg_partman extension)

-- List partitioning
CREATE TABLE orders (...) PARTITION BY LIST (region);
CREATE TABLE orders_asia PARTITION OF orders FOR VALUES IN ('VN', 'TH', 'SG');
CREATE TABLE orders_us PARTITION OF orders FOR VALUES IN ('US', 'CA');

-- Hash partitioning
CREATE TABLE logs (...) PARTITION BY HASH (user_id);
```

### 1.4 Materialized Views

```sql
-- Tạo materialized view (pre-computed, stored on disk)
CREATE MATERIALIZED VIEW mv_daily_sales AS
SELECT
    DATE_TRUNC('day', created_at) AS date,
    category,
    COUNT(*) AS order_count,
    SUM(amount) AS revenue
FROM orders
WHERE status = 'completed'
GROUP BY 1, 2;

-- Refresh (cần chạy thủ công hoặc schedule)
REFRESH MATERIALIZED VIEW mv_daily_sales;
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_sales; -- Không lock reads

-- Index trên materialized view
CREATE UNIQUE INDEX idx_mv_daily ON mv_daily_sales(date, category);
```

### 1.5 Optimization Tips tổng hợp

| Tip | Chi tiết |
|---|---|
| Index columns trong WHERE, JOIN, ORDER BY | Giảm full table scan |
| Tránh `SELECT *` | Chỉ lấy columns cần thiết |
| Dùng `EXISTS` thay `IN` cho subquery lớn | EXISTS dừng sớm khi tìm thấy |
| Tránh functions trên indexed columns | `WHERE date >= '...'` thay vì `WHERE YEAR(date) = ...` |
| Partition bảng lớn theo time | Partition pruning |
| ANALYZE tables thường xuyên | Cập nhật statistics cho optimizer |
| Connection pooling | PgBouncer, pgpool |

---

## Phần 2: Data Governance

### 2.1 Data Catalog

Tool quản lý metadata, giúp tìm kiếm và hiểu data.

| Tool | Đặc điểm | License |
|---|---|---|
| **DataHub** (LinkedIn) | Full-featured, popular | Open Source |
| **OpenMetadata** | Modern, easy setup | Open Source |
| **Apache Atlas** | Hadoop ecosystem | Open Source |
| **Atlan** | SaaS, beautiful UI | Commercial |
| **Alation** | Enterprise leader | Commercial |

**Data Catalog cung cấp:**
- **Search & Discovery** — tìm kiếm data assets
- **Schema** — cấu trúc bảng, columns, types
- **Lineage** — data đến từ đâu, đi đến đâu
- **Ownership** — ai sở hữu, ai chịu trách nhiệm
- **Documentation** — mô tả business context
- **Quality metrics** — freshness, completeness

### 2.2 Data Lineage

```
Lineage tracking: nguồn gốc và hành trình của data

API Orders → Bronze Table → Silver Table → Gold Table → Dashboard
                  │                            │
                  └── Audit Table              └── ML Feature Store
```

### 2.3 PII & Data Privacy

| PII Type | Ví dụ | Handling |
|---|---|---|
| **Direct PII** | Tên, email, phone, SSN | Encryption / Masking |
| **Indirect PII** | IP, device ID, location | Anonymization |
| **Sensitive** | Health, financial, political | Strict access control |

```sql
-- Column-level masking
CREATE VIEW public_customers AS
SELECT
    id,
    LEFT(name, 1) || '***' AS name,           -- Masking
    REGEXP_REPLACE(email, '.+@', '***@') AS email,
    MD5(phone) AS phone_hash,                   -- Hashing
    city,
    created_at
FROM customers;

-- Row-level security (PostgreSQL)
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_access ON customers
    USING (region = current_setting('app.current_region'));
```

### 2.4 Compliance

| Regulation | Region | Key Requirements |
|---|---|---|
| **GDPR** | EU | Right to erasure, consent, DPO |
| **CCPA** | California | Right to know, delete, opt-out |
| **PDPA** | Thailand | Consent, data breach notification |
| **PIPL** | China | Consent, cross-border transfer |

**Cho DE cần biết:**
- Implement **data deletion** pipeline (right to be forgotten)
- **Audit logging** — ai truy cập data gì, khi nào
- **Data retention policies** — tự động xóa data hết hạn
- **Encryption** at rest và in transit

---

## ✅ Checklist

- [ ] EXPLAIN ANALYZE — đọc và interpret execution plan
- [ ] Index types: B-tree, GIN, BRIN, Partial, Expression
- [ ] Table Partitioning: Range, List, Hash
- [ ] Materialized Views
- [ ] Query optimization techniques
- [ ] Hiểu Data Catalog (DataHub / OpenMetadata)
- [ ] Data Lineage tracking
- [ ] PII detection, masking, anonymization
- [ ] GDPR/CCPA compliance basics
