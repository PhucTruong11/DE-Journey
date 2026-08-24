# ⚙️ Ứng dụng DSA trong Data Engineering

> Tổng hợp cách các khái niệm DSA xuất hiện trong công việc thực tế của DE.

---

## 1. Mapping DSA → DE Tools

| Cấu trúc dữ liệu | Công cụ DE sử dụng | Chi tiết |
|---|---|---|
| **Hash Map** | Spark Hash Join, Redis, Dict lookup | Build hash table từ bảng nhỏ → probe O(1) |
| **B-Tree / B+ Tree** | PostgreSQL Index, MySQL Index | Database index cho range query + exact match |
| **LSM Tree** | Cassandra, RocksDB, HBase | Write-optimized, dùng cho time-series/IoT |
| **Log (Append-only)** | Kafka, WAL (Write-Ahead Log) | Ghi tuần tự, không sửa/xóa — cực nhanh |
| **Queue** | Kafka, RabbitMQ, SQS, Celery | FIFO processing, message passing |
| **DAG (Directed Acyclic Graph)** | Airflow, dbt, Spark execution plan | Dependency resolution, task scheduling |
| **Heap / Priority Queue** | Job scheduler, Top-K queries | Ưu tiên task/record theo criteria |
| **Bloom Filter** | Spark join optimization, Cassandra | Kiểm tra "chắc chắn không có" nhanh O(1) |

---

## 2. Chi tiết từng ứng dụng

### Hash Table → Hash Join (Spark/SQL)

```
Table A (10M rows) JOIN Table B (1K rows)

Bước 1: Build hash table từ Table B (nhỏ)
         {"key1": row1, "key2": row2, ...}   → O(m)

Bước 2: Duyệt Table A, mỗi row lookup hash table
         hash_table.get(row.key)              → O(1) × n lần

Tổng: O(n + m) thay vì O(n × m) ← tiết kiệm hàng triệu lần!
```

### B-Tree → Database Index

```
                    [50]
                   /    \
              [20,30]   [60,80]
              / | \      / | \
           [10][25][35][55][70][90]

Query: WHERE id = 25
Path:  50 → 20,30 → 25  (chỉ 3 bước cho hàng triệu rows)
```

### DAG → Airflow Task Dependencies

```python
# Airflow DAG = Directed Acyclic Graph
# Topological sort quyết định thứ tự chạy

extract_api >> transform_data >> [load_warehouse, load_lake]
#    ↓              ↓                    ↓
# Chạy 1st      Chạy 2nd         Chạy parallel (3rd)
```

### Log Structure → Kafka

```
Kafka Partition = Append-only Log

Offset:  0    1    2    3    4    5    ...
Data:   [A]  [B]  [C]  [D]  [E]  [F]  ...

- Producer chỉ APPEND vào cuối → O(1) write
- Consumer đọc theo offset → O(1) seek
- Không sửa/xóa message → immutable
- Đây là lý do Kafka cực kỳ nhanh (sequential I/O)
```

---

## 3. Performance Patterns cho DE

### Pattern 1: Trade Space for Time

```python
# ❌ Slow: O(n²) — check duplicate bằng nested loop
for i in range(len(data)):
    for j in range(i+1, len(data)):
        if data[i]["id"] == data[j]["id"]:
            # duplicate found

# ✅ Fast: O(n) — dùng set (trade memory for speed)
seen = set()
for record in data:
    if record["id"] in seen:
        # duplicate found
    seen.add(record["id"])
```

### Pattern 2: Pre-compute & Cache

```python
# ❌ Slow: Query DB mỗi lần cần lookup
for order in orders:
    product = db.query(f"SELECT * FROM products WHERE id = {order['pid']}")

# ✅ Fast: Load 1 lần vào dict, lookup O(1)
products = {p["id"]: p for p in db.query("SELECT * FROM products")}
for order in orders:
    product = products[order["pid"]]  # O(1)
```

### Pattern 3: Streaming with Bounded Buffer

```python
from collections import deque

# Sliding window — tính moving average
# Dùng deque với maxlen (bounded buffer)
window = deque(maxlen=7)  # 7-day window

for daily_revenue in revenue_stream:
    window.append(daily_revenue)
    moving_avg = sum(window) / len(window)
    print(f"7-day avg: {moving_avg}")
```

---

## 4. Checklist DSA cho Data Engineer

- [ ] Hiểu Big O notation (O(1), O(n), O(n log n), O(n²))
- [ ] Biết khi nào dùng dict/set thay cho list
- [ ] Hiểu tại sao Hash Join nhanh hơn Nested Loop
- [ ] Biết B-Tree index hoạt động như thế nào (khái niệm)
- [ ] Hiểu Stack (LIFO) và Queue (FIFO)
- [ ] Biết Kafka dùng append-only log
- [ ] Hiểu Airflow DAG = Directed Acyclic Graph
- [ ] Biết trade-off Space vs Time
- [ ] Có thể giải thích Binary Search
- [ ] Hiểu sorting complexity và tại sao database cần index
