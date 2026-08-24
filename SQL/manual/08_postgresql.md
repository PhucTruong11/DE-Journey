# 📖 PostgreSQL — Quản Trị & Thực Hành

## PostgreSQL là gì?

PostgreSQL là **hệ quản trị CSDL quan hệ (RDBMS)** mã nguồn mở, mạnh nhất, được dùng rộng rãi trong Data Engineering.

---

## 🔧 Cài Đặt & Kết Nối

### Cài đặt
- **Windows**: Tải từ https://www.postgresql.org/download/
- **Docker** (khuyên dùng):
```bash
docker run -d --name postgres-dev \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=secret \
  -e POSTGRES_DB=mydb \
  -p 5432:5432 \
  -v pgdata:/var/lib/postgresql/data \
  postgres:16
```

### Kết nối
| Tool | Mô tả |
|------|--------|
| **DataGrip** | IDE database chuyên nghiệp (JetBrains) |
| **DBeaver** | Free, hỗ trợ nhiều DB |
| **pgAdmin** | Tool chính thức của PostgreSQL |
| **psql** | CLI client |

```bash
# Kết nối bằng psql
psql -h localhost -p 5432 -U admin -d mydb
```

---

## 📋 Các Lệnh Quản Trị

```sql
-- Database
CREATE DATABASE mydb;
DROP DATABASE mydb;
\l                        -- Liệt kê databases (psql)

-- Schema
CREATE SCHEMA analytics;
SET search_path TO analytics, public;

-- User & Permissions
CREATE USER analyst WITH PASSWORD 'pass123';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analyst;
GRANT USAGE ON SCHEMA analytics TO analyst;
REVOKE ALL ON SCHEMA public FROM analyst;

-- Xem thông tin
\dt                       -- Liệt kê tables
\d employees              -- Mô tả bảng employees
\dn                       -- Liệt kê schemas
\du                       -- Liệt kê users/roles
```

---

## 🔑 Constraints (Ràng Buộc)

```sql
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,                              -- Primary Key
    customer_id INT NOT NULL REFERENCES customers(id),  -- Foreign Key
    email VARCHAR(100) UNIQUE,                          -- Unique
    amount NUMERIC CHECK (amount >= 0),                 -- Check
    status VARCHAR(20) DEFAULT 'pending',               -- Default
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📐 Normalization

| Normal Form | Quy tắc | Ví dụ vi phạm |
|-------------|---------|---------------|
| **1NF** | Mỗi cột chỉ chứa 1 giá trị atomic | Cột `phones` chứa "123, 456" |
| **2NF** | 1NF + không có partial dependency | Cột phụ thuộc vào 1 phần composite key |
| **3NF** | 2NF + không có transitive dependency | `city` → `zip_code` → `state` |
| **BCNF** | Mọi determinant phải là candidate key | Hiếm khi cần thiết |

---

## ⚡ Index & Performance

```sql
-- Tạo index
CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_orders_customer ON orders(customer_id);

-- Xem execution plan
EXPLAIN ANALYZE SELECT * FROM orders WHERE order_date > '2024-01-01';

-- Xem kích thước bảng/index
SELECT pg_size_pretty(pg_total_relation_size('orders'));
SELECT pg_size_pretty(pg_indexes_size('orders'));
```

---

## 💡 Tips

- Luôn dùng `SERIAL` hoặc `BIGSERIAL` cho primary key auto-increment
- `TIMESTAMP WITH TIME ZONE` (timestamptz) tốt hơn `TIMESTAMP` thường
- `NUMERIC` cho tiền tệ (không dùng `FLOAT` — mất chính xác)
- Backup: `pg_dump mydb > backup.sql` | Restore: `psql mydb < backup.sql`

---

## 📚 Tài Nguyên

| Nguồn | Link |
|-------|------|
| PostgreSQL Official Docs | https://www.postgresql.org/docs/ |
| PostgreSQL Tutorial | https://www.postgresqltutorial.com |
| pgExercises | https://pgexercises.com |
