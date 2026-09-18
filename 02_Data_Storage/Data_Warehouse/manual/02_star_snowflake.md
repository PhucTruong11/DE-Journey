# 📖 Star Schema & Snowflake Schema

## Star Schema ⭐

Gồm 1 **Fact table** ở trung tâm + nhiều **Dimension tables** xung quanh.

```
              ┌─────────────┐
              │ dim_product  │
              │ product_id   │
              │ name, category│
              └──────┬───────┘
                     │
┌──────────┐   ┌─────┴──────────┐   ┌──────────────┐
│ dim_date │───│  fact_sales     │───│ dim_customer  │
│ date_id  │   │ date_id (FK)   │   │ customer_id   │
│ year     │   │ product_id (FK)│   │ name, city    │
│ month    │   │ customer_id(FK)│   │ segment       │
│ quarter  │   │ quantity       │   └──────────────┘
└──────────┘   │ revenue        │
               │ discount       │
               └────────────────┘
```

```sql
-- Fact table
CREATE TABLE fact_sales (
    sale_id SERIAL PRIMARY KEY,
    date_id INT REFERENCES dim_date(date_id),
    product_id INT REFERENCES dim_product(product_id),
    customer_id INT REFERENCES dim_customer(customer_id),
    quantity INT,
    revenue NUMERIC(12, 2),
    discount NUMERIC(5, 2)
);

-- Dimension table
CREATE TABLE dim_product (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    category VARCHAR(50),
    brand VARCHAR(50),
    price NUMERIC(10, 2)
);
```

## Snowflake Schema ❄️

Giống Star nhưng dimension tables được **normalize thêm**.

```
dim_category ──→ dim_product ──→ fact_sales ←── dim_customer
                                      ↑
                                  dim_date
```

```sql
-- Dimension bị normalize
CREATE TABLE dim_category (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(50)
);

CREATE TABLE dim_product (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    category_id INT REFERENCES dim_category(category_id),  -- FK → dim_category
    price NUMERIC(10, 2)
);
```

## Star vs Snowflake

| | Star ⭐ | Snowflake ❄️ |
|--|---------|-------------|
| Dimension | Denormalized (1 bảng) | Normalized (nhiều bảng) |
| Query | Ít JOIN → nhanh hơn | Nhiều JOIN → chậm hơn |
| Storage | Dư thừa data → tốn hơn | Ít dư thừa → tiết kiệm |
| Đơn giản | ✅ Dễ hiểu | ❌ Phức tạp hơn |
| Phổ biến | Phổ biến hơn | Ít dùng |

> 🎯 **Thực tế**: Star Schema phổ biến hơn vì query nhanh và dễ hiểu. Snowflake chỉ dùng khi dimension rất lớn cần tiết kiệm storage.

## Fact vs Dimension

| Fact Table | Dimension Table |
|-----------|----------------|
| Chứa **metrics** (số liệu) | Chứa **attributes** (mô tả) |
| revenue, quantity, cost | name, category, date, city |
| Dòng mới = event mới | Ít thay đổi |
| Rất nhiều dòng | Ít dòng hơn |
