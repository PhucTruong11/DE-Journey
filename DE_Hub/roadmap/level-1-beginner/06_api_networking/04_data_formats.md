## 4. Data Formats

| Format | Ưu điểm | Nhược điểm | Dùng cho |
|---|---|---|---|
| **JSON** | Human-readable, flexible | Verbose, no schema | APIs, configs |
| **CSV** | Simple, universal | No types, escaping issues | Simple tabular data |
| **Parquet** | Columnar, compressed, typed | Binary, not human-readable | Data pipeline (ưu tiên!) |
| **Avro** | Row-based, schema evolution | Less common | Kafka, streaming |
| **Protocol Buffers** | Compact, fast, typed | Need .proto files | gRPC, high-performance |

---
