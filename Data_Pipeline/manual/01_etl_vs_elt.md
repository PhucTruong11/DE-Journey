# 📖 ETL vs ELT — So Sánh Chi Tiết

## ETL (Extract → Transform → Load)

```
Source → Transform (trước khi load) → Data Warehouse
```

- Transform xảy ra **trước** khi load vào DWH
- Cần compute riêng để transform (Python, Spark)
- Traditional approach

## ELT (Extract → Load → Transform)

```
Source → Load (raw data) → Transform (trong DWH) → Curated tables
```

- Load raw data vào DWH **trước**, transform **bằng SQL trong DWH**
- Tận dụng compute power của DWH (BigQuery, Snowflake)
- Modern approach — dùng **dbt** để transform

## So sánh

| Tiêu chí | ETL | ELT |
|----------|-----|-----|
| Transform ở đâu? | Bên ngoài DWH | Trong DWH |
| Công cụ transform | Python, Spark | SQL, dbt |
| Raw data trong DWH? | Không (chỉ data đã clean) | Có (raw + clean) |
| Tốc độ load | Chậm hơn (transform trước) | Nhanh (load raw) |
| Flexibility | Cần code lại pipeline | Chỉ cần sửa SQL/dbt model |
| Phổ biến | Legacy systems | Modern data stack |
| Chi phí compute | Riêng (server/Spark) | DWH (pay per query) |

## Khi nào dùng cái nào?

| Dùng ETL | Dùng ELT |
|---------|---------|
| Data cần transform phức tạp (ML, NLP) | Transform chủ yếu bằng SQL |
| Sensitive data (transform + mask trước khi load) | DWH mạnh (BigQuery, Snowflake) |
| Legacy DWH không đủ compute | Modern data stack |
| Streaming data | Batch processing |

## Modern Data Stack (ELT)

```
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ Airbyte  │ → │ BigQuery │ → │   dbt    │ → │ Looker   │
│ Fivetran │   │ Snowflake│   │ (SQL     │   │ Power BI │
│ (Extract │   │ (Load    │   │ transform│   │ (Serve)  │
│  + Load) │   │  raw)    │   │  + test) │   │          │
└──────────┘   └──────────┘   └──────────┘   └──────────┘
                    Orchestrated by: Airflow
```
