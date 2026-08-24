# 🏗️ Data Warehouse & Data Modeling

> Level: **Intermediate** | Thời gian gợi ý: **3–4 tuần**

---

## 📌 Tổng quan

Data Warehouse (DWH) là hệ thống lưu trữ trung tâm, tối ưu cho **phân tích** (OLAP), khác với database vận hành (OLTP).

---

## 1. OLTP vs OLAP

| Đặc điểm | OLTP | OLAP |
|---|---|---|
| **Mục đích** | Xử lý giao dịch | Phân tích dữ liệu |
| **Operations** | INSERT, UPDATE, DELETE | SELECT (phức tạp) |
| **Design** | Normalized (3NF) | Denormalized (Star/Snowflake) |
| **Data size** | GB | TB–PB |
| **Users** | App, operations | Analysts, BI tools |
| **Query** | Đơn giản, nhanh | Phức tạp, aggregation |
| **Ví dụ** | PostgreSQL, MySQL | BigQuery, Redshift, Snowflake |

---

## 2. Data Warehouse vs Data Lake vs Data Lakehouse

| | Data Warehouse | Data Lake | Data Lakehouse |
|---|---|---|---|
| **Data type** | Structured | Raw (tất cả) | Tất cả |
| **Schema** | Schema-on-write | Schema-on-read | Schema-on-write + read |
| **Format** | Proprietary | Open (Parquet, JSON) | Open (Delta, Iceberg) |
| **ACID** | ✅ | ❌ | ✅ |
| **Cost** | Cao | Thấp | Trung bình |
| **Use case** | BI, reporting | ML, exploration | Unified analytics |
| **Ví dụ** | BigQuery, Snowflake | S3, GCS | Delta Lake, Iceberg |

---

## 3. ETL vs ELT

```
ETL: Source → [Transform] → Load vào DWH
     Transform ở staging server (ngoài DWH)

ELT: Source → Load vào DWH → [Transform]
     Transform trong DWH (dùng SQL, dbt)
```

| | ETL | ELT |
|---|---|---|
| **Transform ở đâu** | Bên ngoài DWH | Trong DWH |
| **Phù hợp** | On-premise, data nhỏ | Cloud DWH, data lớn |
| **Tool** | Airflow, Spark | dbt, BigQuery SQL |
| **Trend** | Legacy | Hiện đại ↗️ |

**⚠️ Trend hiện tại:** ELT đang phổ biến hơn nhờ cloud DWH mạnh mẽ (BigQuery, Snowflake). Dùng dbt để transform trong DWH.

---

## 4. Dimensional Modeling

### 4.1 Star Schema

```
          ┌──────────────┐
          │ dim_customers│
          │──────────────│
          │ customer_id  │
          │ name         │
          │ email        │
          │ city         │
          └──────┬───────┘
                 │
┌──────────────┐ │ ┌──────────────┐
│ dim_products │ │ │  dim_dates   │
│──────────────│ │ │──────────────│
│ product_id   │ │ │ date_key     │
│ name         │ │ │ full_date    │
│ category     │ │ │ year         │
│ brand        │ │ │ quarter      │
└──────┬───────┘ │ │ month        │
       │         │ │ day_of_week  │
       │    ┌────┴─┴──────┐      │
       └────┤ fact_sales   ├─────┘
            │──────────────│
            │ sale_id      │
            │ customer_id  │ (FK)
            │ product_id   │ (FK)
            │ date_key     │ (FK)
            │ quantity     │
            │ unit_price   │
            │ total_amount │
            │ discount     │
            └──────────────┘
```

#### Fact Table (Bảng sự kiện)
- Chứa **measurements/metrics** (số liệu đo lường)
- Columns: Foreign Keys + Measures
- Ví dụ: `fact_sales`, `fact_orders`, `fact_page_views`

| Loại Fact | Mô tả | Ví dụ |
|---|---|---|
| **Transaction** | Mỗi row = 1 event | Mỗi đơn hàng |
| **Periodic Snapshot** | Mỗi row = trạng thái tại 1 thời điểm | Số dư cuối ngày |
| **Accumulating Snapshot** | Mỗi row = lifecycle của 1 process | Đơn hàng: tạo → xác nhận → giao → hoàn thành |

#### Dimension Table (Bảng chiều)
- Chứa **descriptive attributes** (thuộc tính mô tả)
- Dùng để filter, group, label
- Ví dụ: `dim_customers`, `dim_products`, `dim_dates`

```sql
-- Ví dụ: Tạo Star Schema
CREATE TABLE dim_dates (
    date_key        INTEGER PRIMARY KEY,  -- 20240115
    full_date       DATE NOT NULL,
    year            INTEGER,
    quarter         INTEGER,
    month           INTEGER,
    month_name      VARCHAR(20),
    day_of_week     INTEGER,
    day_name        VARCHAR(20),
    is_weekend      BOOLEAN,
    is_holiday      BOOLEAN
);

CREATE TABLE dim_customers (
    customer_key    SERIAL PRIMARY KEY,    -- Surrogate Key
    customer_id     VARCHAR(50) NOT NULL,  -- Natural Key
    name            VARCHAR(200),
    email           VARCHAR(255),
    city            VARCHAR(100),
    country         VARCHAR(100),
    segment         VARCHAR(50),
    effective_date  DATE,
    expiry_date     DATE,
    is_current      BOOLEAN DEFAULT TRUE   -- SCD Type 2
);

CREATE TABLE fact_sales (
    sale_id         BIGSERIAL PRIMARY KEY,
    date_key        INTEGER REFERENCES dim_dates(date_key),
    customer_key    INTEGER REFERENCES dim_customers(customer_key),
    product_key     INTEGER REFERENCES dim_products(product_key),
    quantity        INTEGER NOT NULL,
    unit_price      DECIMAL(10,2),
    discount_pct    DECIMAL(5,2) DEFAULT 0,
    total_amount    DECIMAL(12,2) NOT NULL
);
```

### 4.2 Snowflake Schema
- Giống Star Schema nhưng dimension tables được **normalize thêm**
- `dim_products` → tách thành `dim_products` + `dim_categories` + `dim_brands`
- Ưu: Tiết kiệm storage, ít redundancy
- Nhược: Query chậm hơn (nhiều JOIN hơn)

### 4.3 Surrogate Key vs Natural Key

| | Surrogate Key | Natural Key |
|---|---|---|
| **Là gì** | Auto-generated (1, 2, 3...) | Business identifier (email, SSN) |
| **Ổn định** | Không bao giờ thay đổi | Có thể thay đổi |
| **Performance** | Nhanh (integer) | Chậm hơn (varchar) |
| **Best practice** | ✅ Dùng làm PK trong DWH | Giữ làm alternate key |

---

## 5. Slowly Changing Dimensions (SCD)

Khi data dimension **thay đổi theo thời gian** (ví dụ: customer đổi địa chỉ).

### SCD Type 1 — Overwrite
```sql
-- Ghi đè giá trị cũ, KHÔNG giữ lịch sử
UPDATE dim_customers
SET city = 'Hà Nội', updated_at = CURRENT_TIMESTAMP
WHERE customer_id = 'C001';
```
- ✅ Đơn giản
- ❌ Mất lịch sử

### SCD Type 2 — Add New Row
```sql
-- Đánh dấu row cũ hết hạn
UPDATE dim_customers
SET is_current = FALSE, expiry_date = CURRENT_DATE - 1
WHERE customer_id = 'C001' AND is_current = TRUE;

-- Thêm row mới
INSERT INTO dim_customers (customer_id, name, city, effective_date, expiry_date, is_current)
VALUES ('C001', 'An Nguyen', 'Hà Nội', CURRENT_DATE, '9999-12-31', TRUE);
```
- ✅ Giữ toàn bộ lịch sử
- ❌ Table lớn hơn, query phức tạp hơn
- **Phổ biến nhất trong DWH**

### SCD Type 3 — Add Column
```sql
-- Thêm column giữ giá trị trước
ALTER TABLE dim_customers ADD COLUMN previous_city VARCHAR(100);

UPDATE dim_customers
SET previous_city = city, city = 'Hà Nội'
WHERE customer_id = 'C001';
```
- ✅ Đơn giản, giữ 1 version cũ
- ❌ Chỉ giữ được 1 lịch sử trước đó

---

## 6. Data Vault (Giới thiệu)

Kiến trúc modeling linh hoạt, phù hợp cho enterprise.

| Component | Mô tả | Ví dụ |
|---|---|---|
| **Hub** | Business key + metadata | `hub_customer (customer_bk, load_date)` |
| **Link** | Quan hệ giữa Hubs | `link_order (customer_hk, product_hk)` |
| **Satellite** | Attributes + history | `sat_customer (name, email, load_date)` |

---

## 7. Kimball vs Inmon

| | Kimball (Bottom-up) | Inmon (Top-down) |
|---|---|---|
| **Approach** | Xây từng Data Mart | Xây Enterprise DWH trước |
| **Model** | Star Schema | 3NF → Data Marts |
| **Tốc độ triển khai** | Nhanh | Chậm |
| **Dễ hiểu** | ✅ Business users hiểu | ❌ Phức tạp |
| **Phù hợp** | SMB, agile teams | Enterprise lớn |

**⚠️ Thực tế:** Phần lớn companies dùng Kimball approach (Star Schema) vì đơn giản và hiệu quả.

---

## 8. Cloud Data Warehouses

### BigQuery (Google Cloud)
```sql
-- Partitioned table
CREATE TABLE `project.dataset.events`
PARTITION BY DATE(event_timestamp)
CLUSTER BY user_id, event_type
AS SELECT * FROM `project.dataset.raw_events`;

-- Query cost estimation
-- BigQuery tính phí theo data scanned
-- Partition + Clustering giảm cost đáng kể
```

### Snowflake
```sql
-- Virtual Warehouse (compute)
CREATE WAREHOUSE analytics_wh
  WAREHOUSE_SIZE = 'MEDIUM'
  AUTO_SUSPEND = 300
  AUTO_RESUME = TRUE;

-- Time travel
SELECT * FROM orders AT(OFFSET => -3600); -- 1 giờ trước
```

---

## ✅ Checklist

- [ ] Phân biệt OLTP vs OLAP
- [ ] Hiểu DWH vs Data Lake vs Lakehouse
- [ ] Hiểu ETL vs ELT
- [ ] Thiết kế Star Schema (Fact + Dimension tables)
- [ ] Hiểu Surrogate Key vs Natural Key
- [ ] Implement SCD Type 1, 2, 3
- [ ] Biết Kimball vs Inmon methodology
- [ ] Sử dụng ít nhất 1 cloud DWH (BigQuery/Snowflake/Redshift)
