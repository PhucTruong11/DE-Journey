# 📖 Data Mart, Data Vault & Medallion Architecture

## Data Mart

Data Mart = **tập con** của Data Warehouse, phục vụ 1 bộ phận/team cụ thể.

```
                  Data Warehouse
                 /      |       \
        Sales Mart  Finance Mart  Marketing Mart
        (Revenue,   (Budget,      (Campaign,
         Orders)     Expenses)     Conversions)
```

## Data Vault

Methodology thiết kế DWH linh hoạt, gồm 3 loại bảng:

```
┌─────────┐     ┌─────────┐     ┌─────────┐
│   HUB   │─────│  LINK   │─────│   HUB   │
│ (Entity)│     │ (Rel.)  │     │ (Entity)│
└────┬────┘     └─────────┘     └────┬────┘
     │                               │
┌────┴────┐                     ┌────┴────┐
│SATELLITE│                     │SATELLITE│
│ (Attrs) │                     │ (Attrs) │
└─────────┘                     └─────────┘
```

| Loại | Chứa gì | Ví dụ |
|------|---------|-------|
| **Hub** | Business key (ID chính) | customer_id, product_id |
| **Link** | Quan hệ giữa Hubs | customer ↔ order |
| **Satellite** | Attributes + history | name, address, timestamp |

## Medallion Architecture 🥇 (Bronze / Silver / Gold)

> Kiến trúc phổ biến trong Data Lakehouse (Delta Lake, Databricks).

```
┌──────────┐    ┌──────────┐    ┌──────────┐
│  BRONZE  │ →  │  SILVER  │ →  │   GOLD   │
│  (Raw)   │    │ (Cleaned)│    │(Business)│
│          │    │          │    │          │
│ • Raw API│    │ • Dedup  │    │ • KPIs   │
│ • Raw CSV│    │ • Clean  │    │ • Metrics│
│ • Raw DB │    │ • Typed  │    │ • Agg    │
│ • As-is  │    │ • Joined │    │ • Ready  │
└──────────┘    └──────────┘    └──────────┘
  "Land"          "Refine"        "Serve"
```

| Layer | Mục đích | Data quality |
|-------|---------|-------------|
| **Bronze** | Raw data, ingested as-is | Thấp (raw) |
| **Silver** | Cleaned, deduplicated, typed | Trung bình |
| **Gold** | Business-ready, aggregated | Cao (production) |

```sql
-- Bronze: Raw data
CREATE TABLE bronze.raw_orders AS
SELECT * FROM source_api_response;

-- Silver: Cleaned
CREATE TABLE silver.orders AS
SELECT DISTINCT
    order_id,
    CAST(order_date AS DATE) AS order_date,
    CAST(amount AS NUMERIC(10,2)) AS amount,
    customer_id
FROM bronze.raw_orders
WHERE order_id IS NOT NULL;

-- Gold: Business metrics
CREATE TABLE gold.daily_revenue AS
SELECT
    order_date,
    COUNT(*) AS total_orders,
    SUM(amount) AS total_revenue,
    AVG(amount) AS avg_order_value
FROM silver.orders
GROUP BY order_date;
```

---

## 💡 Tips

- **Star Schema** = phổ biến nhất cho BI/Analytics
- **Data Vault** = dùng khi cần flexibility cao, nhiều source systems
- **Medallion** = standard cho Data Lakehouse (Databricks, Delta Lake)
- Bắt đầu với **Star Schema + Medallion** — cover được 90% use cases
