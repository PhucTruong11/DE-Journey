# 📖 DWH Concepts — OLTP vs OLAP, DWH vs Lake

## Data Warehouse là gì?

Data Warehouse = kho dữ liệu tập trung, **đã qua xử lý**, tối ưu cho **phân tích** và **báo cáo**.

```
Source Systems    →    Data Warehouse    →    BI/Analytics
(OLTP)                 (OLAP)                (Reports)

App DB ──┐
CRM ─────┼── ETL/ELT ──→ DWH ──→ Dashboard
API ─────┘                        Report
```

## DWH vs Data Lake vs Lakehouse

| | DWH 🗄️ | Data Lake 🌊 | Lakehouse 🏠 |
|--|---------|-------------|-------------|
| Data | Structured only | All types (raw) | All types + ACID |
| Schema | Schema-on-Write | Schema-on-Read | Both |
| Query | Rất nhanh (SQL) | Chậm nếu không tối ưu | Nhanh (SQL + engine) |
| Cost | Cao | Thấp | Trung bình |
| ACID | ✅ | ❌ | ✅ |
| Use case | BI, Report | ML, Raw data | Cả BI + ML |
| Tools | BigQuery, Snowflake | S3, GCS | Delta Lake, Iceberg |

## ETL vs ELT

```
ETL: Source → Transform (bên ngoài) → Load vào DWH
ELT: Source → Load (raw) vào DWH → Transform (trong DWH bằng SQL/dbt)
```

| | ETL | ELT |
|--|-----|-----|
| Transform ở đâu? | Bên ngoài (Python, Spark) | Trong DWH (SQL, dbt) |
| Modern? | Traditional | Modern Data Stack |
| Flexibility | Code-heavy | SQL-first |

## Kimball vs Inmon

| | Kimball (Bottom-up) | Inmon (Top-down) |
|--|---------------------|-------------------|
| Approach | Data Marts trước → DWH | DWH trước → Data Marts |
| Schema | Star Schema (denormalized) | 3NF (normalized) |
| Speed | Nhanh deploy | Chậm, cần planning kỹ |
| Dùng nhiều | Phổ biến hơn | Enterprise lớn |
