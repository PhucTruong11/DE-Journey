# 📘 Data Warehouse — Manual Tổng Quan

> Folder này chứa kiến thức về Data Warehouse, Data Modeling, và các kiến trúc lưu trữ dữ liệu — trung tâm của Data Engineering.

---

## 🎯 Mục Tiêu

- Hiểu OLTP vs OLAP
- Thiết kế Star Schema & Snowflake Schema
- Hiểu Slowly Changing Dimensions (SCD)
- Biết khái niệm Data Mart, Data Vault
- Hiểu Medallion Architecture (Bronze/Silver/Gold)

---

## 📂 Cấu Trúc Folder

```
Data_Warehouse/
└── manual/
    ├── README.md                  ← 📘 Bạn đang ở đây
    ├── 01_concepts.md             ← OLTP vs OLAP, DWH vs Lake vs Lakehouse
    ├── 02_star_snowflake.md       ← Star Schema, Snowflake Schema
    ├── 03_scd.md                  ← Slowly Changing Dimensions Type 1, 2, 3
    └── 04_data_mart_vault.md      ← Data Mart, Data Vault, Medallion Architecture
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap: `DE_Hub/roadmap/level-2-intermediate/01_data_warehouse_modeling.md`

---

## ⚡ OLTP vs OLAP

| | OLTP | OLAP |
|--|------|------|
| **Mục đích** | Xử lý giao dịch | Phân tích dữ liệu |
| **Ví dụ** | Đặt hàng, chuyển tiền | Report doanh thu, dashboard |
| **Query** | INSERT/UPDATE nhiều | SELECT/Aggregate nhiều |
| **Data** | Current, chi tiết | Historical, tổng hợp |
| **Schema** | Normalized (3NF) | Denormalized (Star/Snowflake) |
| **Users** | App/website | Analyst, Manager |
| **DB** | PostgreSQL, MySQL | BigQuery, Snowflake, Redshift |
