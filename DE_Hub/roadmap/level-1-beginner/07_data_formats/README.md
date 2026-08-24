# 📦 Data Formats cho Data Engineering

> Level: **Beginner** | Đọc sau khi: Python, SQL cơ bản

---

## 📌 Tại sao cần hiểu Data Formats?

Chọn đúng format có thể giúp:
- **Query nhanh hơn 10–100x** (columnar vs row-based)
- **Tiết kiệm 70–90% storage** (compression)
- **Tương thích với toàn bộ hệ sinh thái** Big Data

---

## 1. Row-based vs Column-based Storage

### Row-based (Traditional)

```
Bảng orders:
┌──────┬────────────┬────────┐
│  id  │  customer  │ amount │
├──────┼────────────┼────────┤
│  1   │  Alice     │ 100    │  ← Row 1 lưu liền nhau trên disk
│  2   │  Bob       │ 200    │  ← Row 2 lưu liền nhau trên disk
│  3   │  Carol     │ 150    │
└──────┴────────────┴────────┘

Phù hợp cho: OLTP (INSERT/UPDATE/DELETE từng row)
Ví dụ: CSV, PostgreSQL, MySQL
```

### Column-based (Columnar)

```
Cùng bảng nhưng lưu theo column:
[id column]:       1, 2, 3
[customer column]: Alice, Bob, Carol
[amount column]:   100, 200, 150

Phù hợp cho: OLAP (SELECT SUM(amount), AVG(amount) từ hàng triệu rows)
→ Chỉ đọc column "amount", bỏ qua "id" và "customer"
→ Compression tốt hơn (cùng kiểu data ở gần nhau)
Ví dụ: Parquet, ORC
```

---

## 2. Các File Formats quan trọng

### CSV — Comma-Separated Values

```csv
order_id,customer,amount,date
1,Alice,100.50,2024-01-15
2,Bob,200.00,2024-01-16
```

| | |
|---|---|
| ✅ Ưu điểm | Human-readable, universal support |
| ❌ Nhược điểm | Không có schema, không compression, chậm khi đọc |
| 📌 Dùng khi | Import/export, chia sẻ với non-technical users |
| 💡 Tip | Luôn specify encoding (UTF-8), có/không có header |

```python
import pandas as pd

# Đọc CSV với type inference
df = pd.read_csv("orders.csv", parse_dates=["date"])

# Ghi CSV
df.to_csv("output.csv", index=False, encoding="utf-8")
```

---

### JSON — JavaScript Object Notation

```json
[
  {"order_id": 1, "customer": "Alice", "amount": 100.5, "items": ["A", "B"]},
  {"order_id": 2, "customer": "Bob", "amount": 200.0, "items": ["C"]}
]
```

| | |
|---|---|
| ✅ Ưu điểm | Flexible schema, nested structures, APIs |
| ❌ Nhược điểm | Verbose, không hiệu quả cho analytics |
| 📌 Dùng khi | REST APIs, config files, semi-structured data |
| 💡 Tip | Dùng JSONL (JSON Lines) cho streaming — mỗi dòng 1 object |

```python
import json

# Đọc JSON
with open("data.json") as f:
    data = json.load(f)

# JSONL (JSON Lines) — tốt hơn cho large files
with open("events.jsonl") as f:
    for line in f:
        event = json.loads(line)  # Parse từng dòng

# pandas
df = pd.read_json("data.jsonl", lines=True)
```

---

### Parquet — Columnar Binary Format ⭐ (Quan trọng nhất)

```
Parquet file structure:
┌────────────────────────────────────┐
│  Row Group 1 (128MB default)       │
│  ├── Column chunk: order_id        │ ← Compressed
│  ├── Column chunk: customer        │ ← Dictionary encoded
│  └── Column chunk: amount          │ ← Delta encoded
├────────────────────────────────────┤
│  Row Group 2                       │
│  └── ...                           │
├────────────────────────────────────┤
│  Footer: Schema + Row Group offsets│ ← Read footer first
└────────────────────────────────────┘
```

| | |
|---|---|
| ✅ Ưu điểm | Columnar, excellent compression (Snappy/Zstd), schema embedded |
| ❌ Nhược điểm | Binary (không đọc được bằng text editor), append phức tạp |
| 📌 Dùng khi | Data Lake, Analytics, DWH, mọi nơi trong Data Engineering |
| 💡 Tip | Partition Parquet theo date column để query nhanh |

```python
import pandas as pd
import pyarrow.parquet as pq

# Đọc Parquet
df = pd.read_parquet("sales.parquet")

# Chỉ đọc columns cần thiết (column pruning — tiết kiệm memory)
df = pd.read_parquet("sales.parquet", columns=["order_id", "amount"])

# Ghi Parquet
df.to_parquet("output.parquet", compression="snappy", index=False)

# Đọc với PyArrow (nhanh hơn pandas cho file lớn)
table = pq.read_table("sales.parquet", filters=[("amount", ">", 100)])
```

```python
# PySpark
df = spark.read.parquet("s3://bucket/sales/")
df.write.mode("overwrite").parquet("s3://bucket/output/")

# Partitioned write (quan trọng cho performance)
df.write \
  .mode("overwrite") \
  .partitionBy("year", "month") \
  .parquet("s3://bucket/sales/")
# → Tạo folder structure: sales/year=2024/month=01/part-*.parquet
# → Query "WHERE year=2024" chỉ đọc 1 partition
```

---

### ORC — Optimized Row Columnar

Tương tự Parquet nhưng tối ưu cho **Hive ecosystem**.

| | |
|---|---|
| ✅ Ưu điểm | Tốt hơn Parquet trong Hive, compression tốt |
| ❌ Nhược điểm | Ít phổ biến hơn Parquet ngoài Hive |
| 📌 Dùng khi | Hive, Spark khi dùng với Hive metastore |

```python
# PySpark
df.write.format("orc").save("output/")
```

---

### Avro — Row-based với Schema

Khác với CSV/JSON, Avro **embed schema** vào file và dùng binary encoding.

| | |
|---|---|
| ✅ Ưu điểm | Schema evolution, compact binary, tốt cho streaming |
| ❌ Nhược điểm | Row-based (không phù hợp analytics), cần schema registry |
| 📌 Dùng khi | **Kafka messages**, message queues, data serialization |
| 💡 Tip | Kafka + Avro + Schema Registry = chuẩn industry cho streaming |

```python
# Kafka với Avro + Schema Registry
from confluent_kafka.avro import AvroProducer
from confluent_kafka import avro

schema_str = """
{
  "type": "record",
  "name": "Order",
  "fields": [
    {"name": "order_id", "type": "int"},
    {"name": "customer", "type": "string"},
    {"name": "amount", "type": "double"}
  ]
}
"""
schema = avro.loads(schema_str)
```

---

### Delta Lake — Parquet + ACID Transactions

```
Delta = Parquet files + _delta_log/ (transaction log)

_delta_log/:
  00000000000000000000.json  ← Transaction 0: CREATE TABLE
  00000000000000000001.json  ← Transaction 1: INSERT 1000 rows
  00000000000000000002.json  ← Transaction 2: UPDATE WHERE ...
  00000000000000000003.json  ← Transaction 3: DELETE WHERE ...
```

| | |
|---|---|
| ✅ Ưu điểm | ACID, Time travel, Schema evolution, UPDATE/DELETE support |
| ❌ Nhược điểm | Chỉ chạy tốt với Spark/Databricks |
| 📌 Dùng khi | **Data Lakehouse**, khi cần UPDATE/DELETE trên data lake |

```python
# PySpark + Delta Lake
df.write.format("delta").mode("overwrite").save("s3://bucket/delta/orders/")

# Time travel — xem data ở thời điểm trước
spark.read.format("delta") \
  .option("versionAsOf", 5) \
  .load("s3://bucket/delta/orders/")

# MERGE (Upsert)
spark.sql("""
  MERGE INTO orders USING updates
  ON orders.id = updates.id
  WHEN MATCHED THEN UPDATE SET *
  WHEN NOT MATCHED THEN INSERT *
""")
```

---

## 3. So sánh tổng quan

| Format | Type | Human-readable | Compression | Schema | Best Use Case |
|--------|------|----------------|-------------|--------|---------------|
| **CSV** | Row | ✅ Yes | ❌ None | ❌ No | Export/Import |
| **JSON** | Row | ✅ Yes | ❌ Poor | ❌ No | APIs, configs |
| **Parquet** | Columnar | ❌ Binary | ✅ Excellent | ✅ Embedded | Analytics (mặc định) |
| **ORC** | Columnar | ❌ Binary | ✅ Excellent | ✅ Embedded | Hive ecosystem |
| **Avro** | Row | ❌ Binary | ✅ Good | ✅ Embedded | Kafka, streaming |
| **Delta** | Columnar+ | ❌ Binary | ✅ Excellent | ✅ + ACID | Lakehouse |

---

## 4. Compression Algorithms

| Algorithm | Compression Ratio | Speed | Splittable |
|-----------|-------------------|-------|-----------|
| **Snappy** | Medium | Very Fast | No (per block) |
| **Gzip** | High | Slow | No |
| **Zstd** | High | Fast | No |
| **LZ4** | Low | Fastest | No |
| **Bzip2** | Very High | Very Slow | Yes |

> 💡 **Khuyên dùng**: Snappy cho development/local. Zstd cho production Parquet (best ratio/speed tradeoff).

---

## ✅ Checklist

- [ ] Giải thích được sự khác biệt Row-based vs Columnar
- [ ] Đọc và ghi CSV/JSON với Python pandas
- [ ] Đọc và ghi Parquet với pandas và PySpark
- [ ] Hiểu khi nào dùng Avro (Kafka) vs Parquet (analytics)
- [ ] Biết Delta Lake là gì và tại sao cần nó
- [ ] Chọn đúng compression algorithm cho use case
- [ ] Thực hành: convert CSV → Parquet và đo sự khác biệt về size
