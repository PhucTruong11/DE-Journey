# 📖 Parquet, Avro, ORC — Big Data Formats

## Parquet — Format quan trọng nhất cho DE

> Column-based, compressed, nhanh cho analytics.

```python
import pandas as pd

# Đọc Parquet
df = pd.read_parquet("data.parquet")

# Ghi Parquet
df.to_parquet("output.parquet", index=False)

# Ghi với compression
df.to_parquet("output.snappy.parquet", compression="snappy")    # Mặc định
df.to_parquet("output.gzip.parquet", compression="gzip")        # Nén mạnh hơn

# PySpark
df = spark.read.parquet("s3://bucket/data/")
df.write.parquet("s3://bucket/output/", mode="overwrite")
```

**Tại sao Parquet quan trọng?**
- Column-based → chỉ đọc cột cần thiết (nhanh hơn 10-100x vs CSV)
- Compression tốt (file nhỏ hơn CSV 5-10x)
- Hỗ trợ schema (biết kiểu dữ liệu mỗi cột)
- Standard format cho Data Lake, Spark, BigQuery, Snowflake

## Avro — Format cho Streaming

> Row-based, schema evolution, dùng nhiều với Kafka.

```python
# Cần cài: pip install fastavro
import fastavro

# Schema
schema = {
    "type": "record",
    "name": "User",
    "fields": [
        {"name": "id", "type": "int"},
        {"name": "name", "type": "string"},
        {"name": "email", "type": ["null", "string"]}  # Nullable
    ]
}

# Ghi Avro
records = [
    {"id": 1, "name": "An", "email": "an@mail.com"},
    {"id": 2, "name": "Binh", "email": None},
]
with open("data.avro", "wb") as f:
    fastavro.writer(f, schema, records)

# Đọc Avro
with open("data.avro", "rb") as f:
    reader = fastavro.reader(f)
    for record in reader:
        print(record)
```

**Tại sao Avro?**
- Schema evolution (thêm/xóa cột mà không break consumers)
- Compact binary format
- Kafka Schema Registry dùng Avro/Protobuf

## So sánh chi tiết

| | Parquet | Avro | ORC |
|--|---------|------|-----|
| Storage | Column | Row | Column |
| Tốt cho | Analytics, SELECT cột | Streaming, full row | Hive, Hadoop |
| Schema evolution | Hạn chế | Tốt | Hạn chế |
| Compression | Rất tốt | Tốt | Rất tốt |
| Ecosystem | Spark, BigQuery, Snowflake | Kafka, Spark | Hive, Presto |
| Khi nào dùng | Data Lake, DWH, BI | Kafka topics, CDC | Legacy Hadoop |

---

## 💡 Tips

- **Parquet** = format mặc định cho Data Lake → học kỹ nhất
- **Avro** = format mặc định cho Kafka → học khi tới Level 3
- **ORC** = chỉ gặp trong Hive/legacy Hadoop → biết sơ là đủ
- Luôn dùng **Snappy** compression cho Parquet (nhanh, balanced)
