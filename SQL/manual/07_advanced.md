# 📖 SQL Nâng Cao — Index, EXPLAIN, Partitioning

## EXPLAIN ANALYZE — Phân tích hiệu năng query

```sql
EXPLAIN ANALYZE
SELECT * FROM employees WHERE department = 'Engineering';
```

**Đọc kết quả:**
- `Seq Scan` — quét toàn bộ bảng (chậm)
- `Index Scan` — dùng index (nhanh)
- `actual time` — thời gian thực tế (ms)
- `rows` — số dòng trả về

## Index Types (PostgreSQL)

| Index | Dùng cho | Ví dụ |
|-------|---------|-------|
| **B-tree** (default) | `=`, `<`, `>`, `BETWEEN`, `ORDER BY` | Cột thường query |
| **Hash** | Chỉ `=` | Exact match |
| **GIN** | Full-text search, JSONB, Array | `@>`, `?`, `to_tsvector` |
| **GiST** | Geometry, Range | PostGIS |
| **BRIN** | Dữ liệu đã sắp xếp tự nhiên (time-series) | `created_at` |

## Materialized View

```sql
-- Tạo materialized view (lưu kết quả vào disk)
CREATE MATERIALIZED VIEW monthly_revenue AS
SELECT
    DATE_TRUNC('month', order_date) AS month,
    SUM(amount) AS total_revenue,
    COUNT(*) AS total_orders
FROM orders
GROUP BY DATE_TRUNC('month', order_date);

-- Refresh khi data thay đổi
REFRESH MATERIALIZED VIEW monthly_revenue;

-- Query nhanh vì đã tính sẵn
SELECT * FROM monthly_revenue ORDER BY month DESC;
```

## Table Partitioning

```sql
-- Tạo bảng phân vùng theo thời gian
CREATE TABLE orders (
    id SERIAL,
    order_date DATE NOT NULL,
    amount NUMERIC
) PARTITION BY RANGE (order_date);

-- Tạo các partition
CREATE TABLE orders_2024 PARTITION OF orders
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE orders_2025 PARTITION OF orders
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
```

## Các kỹ thuật tối ưu khác

```sql
-- COALESCE — thay NULL bằng giá trị mặc định
SELECT COALESCE(phone, 'N/A') FROM employees;

-- CASE WHEN — logic điều kiện
SELECT first_name,
    CASE
        WHEN salary > 80000 THEN 'Senior'
        WHEN salary > 50000 THEN 'Mid'
        ELSE 'Junior'
    END AS level
FROM employees;

-- STRING_AGG — gộp chuỗi
SELECT department, STRING_AGG(first_name, ', ') AS members
FROM employees
GROUP BY department;

-- DATE functions
SELECT DATE_TRUNC('month', hire_date) AS month, COUNT(*)
FROM employees
GROUP BY DATE_TRUNC('month', hire_date);
```

---

## 💡 Tips

- Luôn chạy `EXPLAIN ANALYZE` trước khi tối ưu
- Index không phải silver bullet — quá nhiều index làm INSERT/UPDATE chậm
- Materialized View tuyệt vời cho report chạy định kỳ
- Partitioning cần thiết khi bảng có > hàng triệu dòng
