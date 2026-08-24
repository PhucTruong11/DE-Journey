# ⚡ Apache Spark & Big Data Processing

> Level: **Advanced** | Thời gian gợi ý: **4–6 tuần**

---

## 📌 Tại sao cần Spark?

- Xử lý data **TB → PB** — Pandas không thể handle
- **Distributed computing** — chạy trên nhiều machines
- Unified engine cho batch + streaming + ML
- PySpark = Python API → dễ học nếu đã biết Python + Pandas

---

## 1. Kiến trúc Spark

```
┌─────────────────────────────────────────┐
│              Driver Program             │
│         (SparkSession / SparkContext)    │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴────────┐
        │  Cluster Manager │ (YARN / K8s / Standalone)
        └────────┬────────┘
                 │
    ┌────────────┼────────────┐
    │            │            │
┌───┴──┐   ┌───┴──┐   ┌───┴──┐
│Executor│  │Executor│  │Executor│
│ Task 1 │  │ Task 3 │  │ Task 5 │
│ Task 2 │  │ Task 4 │  │ Task 6 │
└────────┘  └────────┘  └────────┘
```

| Component | Mô tả |
|---|---|
| **Driver** | Main program, tạo SparkSession, quản lý job |
| **Cluster Manager** | Phân bổ resources (YARN, Kubernetes, Standalone) |
| **Executor** | Worker process trên mỗi node, chạy tasks |
| **Task** | Đơn vị nhỏ nhất, xử lý 1 partition |
| **Partition** | Data được chia thành chunks để xử lý parallel |

### Lazy Evaluation
- Spark **không thực thi ngay** khi gọi transformation
- Chỉ thực thi khi gặp **action** (collect, show, write, count)
- Giúp Spark tối ưu execution plan

---

## 2. PySpark — DataFrame API

### 2.1 Setup & Basic Operations

```python
from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import *

# Tạo SparkSession
spark = SparkSession.builder \
    .appName("SalesETL") \
    .config("spark.sql.shuffle.partitions", 200) \
    .config("spark.sql.adaptive.enabled", True) \
    .getOrCreate()

# Đọc data
df = spark.read.parquet("s3://data-lake/raw/sales/")
df = spark.read.csv("data.csv", header=True, inferSchema=True)
df = spark.read.json("data.json")

# Xem data
df.show(10)
df.printSchema()
df.count()
df.describe().show()
df.columns
df.dtypes
```

### 2.2 Transformations

```python
# Select & Alias
df.select("name", "salary", F.col("salary") * 12).alias("annual"))

# Filter
active = df.filter(F.col("status") == "active")
active = df.where((F.col("age") > 25) & (F.col("city") == "HCM"))

# Add/Modify columns
df = df.withColumn("full_name", F.concat("first_name", F.lit(" "), "last_name"))
df = df.withColumn("created_date", F.to_date("created_at"))
df = df.withColumn("year", F.year("created_date"))
df = df.withColumn("salary_k", F.round(F.col("salary") / 1000, 2))

# Drop columns
df = df.drop("temp_column", "debug_column")

# Rename
df = df.withColumnRenamed("old_name", "new_name")

# Cast types
df = df.withColumn("amount", F.col("amount").cast("decimal(12,2)"))

# Null handling
df = df.fillna({"city": "Unknown", "salary": 0})
df = df.dropna(subset=["customer_id", "order_id"])

# Distinct & Dedup
df.distinct()
df.dropDuplicates(["customer_id", "order_date"])

# Sort
df.orderBy(F.col("salary").desc())
```

### 2.3 Aggregation

```python
# GroupBy
summary = df.groupBy("department").agg(
    F.count("*").alias("employee_count"),
    F.avg("salary").alias("avg_salary"),
    F.sum("salary").alias("total_salary"),
    F.min("salary").alias("min_salary"),
    F.max("salary").alias("max_salary"),
    F.countDistinct("city").alias("unique_cities")
)

# Pivot
pivot = df.groupBy("year").pivot("category").agg(F.sum("revenue"))
```

### 2.4 Joins

```python
# Inner join
result = orders.join(customers, orders.customer_id == customers.id, "inner")

# Left join
result = customers.join(orders, "customer_id", "left")

# Multiple conditions
result = df1.join(
    df2,
    (df1.key1 == df2.key1) & (df1.date == df2.date),
    "left"
)

# Broadcast join — cho bảng nhỏ (< 10MB)
from pyspark.sql.functions import broadcast
result = big_df.join(broadcast(small_df), "key_column")
```

### 2.5 Window Functions

```python
from pyspark.sql.window import Window

# Define window
window_spec = Window.partitionBy("department").orderBy(F.col("salary").desc())

df = df.withColumn("rank", F.rank().over(window_spec))
df = df.withColumn("row_num", F.row_number().over(window_spec))
df = df.withColumn("prev_salary", F.lag("salary", 1).over(window_spec))

# Running total
window_cumsum = Window.partitionBy("customer_id").orderBy("order_date")
df = df.withColumn("running_total", F.sum("amount").over(window_cumsum))
```

### 2.6 Spark SQL

```python
# Register DataFrame as temp view
df.createOrReplaceTempView("sales")

# Query bằng SQL
result = spark.sql("""
    SELECT
        DATE_TRUNC('month', sale_date) AS month,
        SUM(amount) AS total_revenue,
        COUNT(DISTINCT customer_id) AS unique_customers
    FROM sales
    WHERE status = 'completed'
    GROUP BY 1
    ORDER BY 1
""")
```

---

## 3. Ghi dữ liệu

```python
# Parquet (khuyên dùng)
df.write.mode("overwrite").parquet("output/sales/")
df.write.mode("append").parquet("output/sales/")

# Partitioned write (quan trọng cho performance)
df.write \
    .mode("overwrite") \
    .partitionBy("year", "month") \
    .parquet("s3://data-lake/processed/sales/")

# CSV
df.write.mode("overwrite").option("header", True).csv("output/")

# Delta Lake
df.write.format("delta").mode("overwrite").save("output/delta/sales/")

# Write to database
df.write \
    .format("jdbc") \
    .option("url", "jdbc:postgresql://host:5432/db") \
    .option("dbtable", "public.sales") \
    .option("user", "user") \
    .option("password", "pass") \
    .mode("append") \
    .save()

# Bucketing
df.write \
    .bucketBy(16, "customer_id") \
    .sortBy("order_date") \
    .saveAsTable("bucketed_sales")
```

**Write Modes:**
| Mode | Mô tả |
|---|---|
| `overwrite` | Xóa data cũ, ghi mới |
| `append` | Thêm vào data có sẵn |
| `ignore` | Không làm gì nếu data tồn tại |
| `errorIfExists` | Error nếu data tồn tại (default) |

---

## 4. Performance Tuning

### 4.1 Partitioning
```python
# Xem số partitions
df.rdd.getNumPartitions()

# Repartition — tăng hoặc giảm, có shuffle
df = df.repartition(200)
df = df.repartition(100, "customer_id")  # Partition theo column

# Coalesce — chỉ giảm, KHÔNG shuffle (nhanh hơn)
df = df.coalesce(10)  # Dùng khi output ít partitions
```

### 4.2 Caching
```python
# Cache DataFrame thường xuyên sử dụng
df.cache()      # Memory only
df.persist()    # Memory + Disk

# Unpersist khi không cần
df.unpersist()
```

### 4.3 Broadcast Join
```python
# Bảng nhỏ (< 10MB) → broadcast để tránh shuffle
result = big_table.join(broadcast(small_lookup_table), "key")

# Config
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 10 * 1024 * 1024)  # 10MB
```

### 4.4 Config quan trọng

```python
spark.conf.set("spark.sql.shuffle.partitions", 200)     # Default 200, adjust theo data size
spark.conf.set("spark.sql.adaptive.enabled", True)       # AQE — tự động optimize
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", True)
spark.conf.set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
```

### 4.5 Anti-patterns cần tránh

| ❌ Tránh | ✅ Thay bằng |
|---|---|
| `collect()` trên data lớn | `show()`, `take()`, `write()` |
| UDF (Python) | Built-in functions |
| Nhiều small files | Coalesce/repartition trước write |
| `count()` nhiều lần | Cache trước |
| Cartesian join | Thêm join condition |

---

## 5. Data Formats

| Format | Type | Compression | Schema | DE Use case |
|---|---|---|---|---|
| **Parquet** | Columnar | ✅ Excellent | ✅ Embedded | Analytics, DWH (phổ biến nhất) |
| **ORC** | Columnar | ✅ Excellent | ✅ Embedded | Hive ecosystem |
| **Avro** | Row-based | ✅ Good | ✅ Embedded | Kafka, streaming |
| **Delta** | Columnar+ | ✅ Excellent | ✅ + ACID | Lakehouse |
| **CSV** | Row-based | ❌ | ❌ | Import/export only |
| **JSON** | Row-based | ❌ | ❌ | APIs, logs |

---

## ✅ Checklist

- [ ] Hiểu kiến trúc Spark (Driver, Executor, Task, Partition)
- [ ] Hiểu Lazy Evaluation, Transformations vs Actions
- [ ] PySpark DataFrame: select, filter, withColumn, groupBy, join
- [ ] Window Functions trong PySpark
- [ ] Spark SQL
- [ ] Ghi data: Parquet, partitionBy, modes
- [ ] Performance: repartition, coalesce, broadcast join, caching
- [ ] Config tuning cơ bản
- [ ] Biết các data formats (Parquet, Avro, ORC, Delta)
