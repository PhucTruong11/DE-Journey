# 🏔️ Data Lake, Lakehouse & Table Formats

> Level: **Advanced** | Thời gian gợi ý: **2–3 tuần**

---

## 📌 Vấn đề của Data Lake truyền thống

- Không có **ACID transactions** → data corruption khi concurrent write
- Không có **schema enforcement** → "data swamp"
- Không support **UPDATE/DELETE** trên files
- Không có **time travel** (rollback)

→ **Lakehouse** giải quyết tất cả bằng open table formats.

---

## 1. Delta Lake (Phổ biến nhất)

### 1.1 Đặc điểm chính
- **ACID transactions** trên data lake (S3, GCS, ADLS)
- **Schema enforcement & evolution**
- **Time travel** (query data ở thời điểm quá khứ)
- **UPDATE, DELETE, MERGE** trên Parquet files
- **Z-ordering** (data clustering cho query performance)
- Open source, backed by Databricks

### 1.2 CRUD Operations

```python
from delta.tables import DeltaTable
from pyspark.sql import functions as F

# WRITE — tạo Delta table
df.write.format("delta").mode("overwrite").save("s3://lake/silver/orders/")

# Partitioned write
df.write.format("delta") \
    .mode("overwrite") \
    .partitionBy("year", "month") \
    .save("s3://lake/silver/orders/")

# READ
df = spark.read.format("delta").load("s3://lake/silver/orders/")

# UPDATE
delta_table = DeltaTable.forPath(spark, "s3://lake/silver/orders/")
delta_table.update(
    condition=F.col("status") == "pending",
    set={"status": F.lit("cancelled"), "updated_at": F.current_timestamp()}
)

# DELETE
delta_table.delete(F.col("created_at") < "2023-01-01")

# MERGE (Upsert) — rất quan trọng cho SCD
delta_table.alias("target").merge(
    source=new_data.alias("source"),
    condition="target.order_id = source.order_id"
).whenMatchedUpdate(set={
    "status": "source.status",
    "amount": "source.amount",
    "updated_at": F.current_timestamp()
}).whenNotMatchedInsertAll().execute()
```

### 1.3 Time Travel

```python
# Query version cụ thể
df_v0 = spark.read.format("delta").option("versionAsOf", 0).load(path)
df_v5 = spark.read.format("delta").option("versionAsOf", 5).load(path)

# Query theo timestamp
df_yesterday = spark.read.format("delta") \
    .option("timestampAsOf", "2024-01-14") \
    .load(path)

# Xem history
delta_table = DeltaTable.forPath(spark, path)
delta_table.history().show()

# Rollback
delta_table.restoreToVersion(3)
```

### 1.4 Optimization

```python
# OPTIMIZE — compact small files
delta_table.optimize().executeCompaction()

# Z-ORDER — cluster data theo columns thường query
delta_table.optimize().executeZOrderBy("customer_id", "order_date")

# VACUUM — xóa old files (default: 7 ngày retention)
delta_table.vacuum(168)  # hours

# Auto-optimization (Databricks)
spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", True)
spark.conf.set("spark.databricks.delta.autoCompact.enabled", True)

# Schema evolution
df_new.write.format("delta") \
    .mode("append") \
    .option("mergeSchema", True) \
    .save(path)
```

---

## 2. Apache Iceberg & Apache Hudi

### Iceberg
- Open table format bởi Netflix
- **Hidden partitioning** — user không cần biết partition structure
- **Partition evolution** — thay đổi partition mà không rewrite data
- Schema evolution mạnh mẽ
- Hỗ trợ tốt bởi: Spark, Trino, Flink, Dremio

### Hudi (Hadoop Upserts Deletes Incrementals)
- Bởi Uber, tối ưu cho **upsert workloads**
- Copy-on-Write (CoW) vs Merge-on-Read (MoR)
- Incremental queries
- Hỗ trợ tốt trên AWS (EMR, Glue, Athena)

### So sánh

| Feature | Delta Lake | Iceberg | Hudi |
|---|---|---|---|
| **Backed by** | Databricks | Netflix/Apple | Uber |
| **ACID** | ✅ | ✅ | ✅ |
| **Time Travel** | ✅ | ✅ | ✅ |
| **Schema Evolution** | ✅ | ✅ Best | ✅ |
| **Partition Evolution** | ❌ | ✅ | Partial |
| **Hidden Partitioning** | ❌ | ✅ | ❌ |
| **Ecosystem** | Spark, Databricks | Broad (Spark, Trino, Flink) | AWS-focused |
| **Community** | Lớn nhất | Đang phát triển nhanh | Moderate |

---

## 3. Medallion Architecture

```
┌─────────┐    ┌──────────┐    ┌─────────┐
│ BRONZE  │───→│  SILVER  │───→│  GOLD   │
│ (Raw)   │    │ (Cleaned)│    │ (Curated)│
└─────────┘    └──────────┘    └─────────┘
```

| Layer | Mô tả | Data Quality | Format |
|---|---|---|---|
| **Bronze** | Raw data, as-is từ source | Low | Delta/Parquet |
| **Silver** | Cleaned, deduplicated, conformed | Medium | Delta |
| **Gold** | Business-level aggregations, ready for BI | High | Delta |

```python
# Bronze: Raw ingestion
raw_df = spark.read.json("s3://landing/orders/")
raw_df.write.format("delta").mode("append").save("s3://lake/bronze/orders/")

# Silver: Clean & validate
bronze_df = spark.read.format("delta").load("s3://lake/bronze/orders/")
silver_df = bronze_df \
    .dropDuplicates(["order_id"]) \
    .filter(F.col("order_id").isNotNull()) \
    .withColumn("amount", F.col("amount").cast("decimal(12,2)")) \
    .withColumn("processed_at", F.current_timestamp())
silver_df.write.format("delta").mode("overwrite").save("s3://lake/silver/orders/")

# Gold: Business aggregation
silver_df = spark.read.format("delta").load("s3://lake/silver/orders/")
gold_df = silver_df.groupBy(
    F.date_trunc("day", "order_date").alias("date"),
    "category"
).agg(
    F.count("*").alias("order_count"),
    F.sum("amount").alias("total_revenue")
)
gold_df.write.format("delta").mode("overwrite") \
    .save("s3://lake/gold/daily_sales/")
```

---

## ✅ Checklist

- [ ] Hiểu vấn đề của Data Lake truyền thống
- [ ] Delta Lake: CRUD operations (đặc biệt MERGE)
- [ ] Time Travel và Rollback
- [ ] Optimization: OPTIMIZE, Z-ORDER, VACUUM
- [ ] Schema evolution
- [ ] Biết Iceberg và Hudi (so sánh trade-offs)
- [ ] Implement Medallion Architecture (Bronze → Silver → Gold)
