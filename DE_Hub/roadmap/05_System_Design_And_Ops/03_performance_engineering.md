# ⚡ Performance Engineering

> Level: **Expert** | Prerequisites: Spark Advanced, Database Internals

---

## 📌 Tại sao Performance Engineering quan trọng?

Ở scale lớn, hiệu năng không phải là "nice to have" — **nó là tiền**. Query chạy 10 phút thay vì 1 phút = 10x chi phí compute. Pipeline chậm = dữ liệu stale = quyết định sai.

---

## 1. Distributed Systems Fundamentals

### CAP Theorem (Revisited — Deeper)

```
         Consistency
              /\
             /  \
            /    \
           /  CP  \
          /--------\
         / CA  | AP \
        /______|_____\
   Availability  Partition Tolerance

- CA: PostgreSQL, MySQL (không tolerate network partition)
- CP: HBase, Zookeeper (consistent khi có partition, sacrifice availability)
- AP: Cassandra, DynamoDB (available khi có partition, eventual consistency)
```

### Consensus Algorithms

**Raft** (dùng trong etcd, CockroachDB, Kafka KRaft):
```
Leader Election:
- Nodes bắt đầu là Follower
- Timeout → trở thành Candidate → request votes
- Majority votes → trở thành Leader
- Leader gửi heartbeats để duy trì vị trí

Log Replication:
Client → [Write Request] → Leader
Leader → [Append Entry] → Followers
Followers xác nhận → Leader commit → Respond to client
```

**2PC (Two-Phase Commit) — Distributed Transactions:**
```
Phase 1 — Prepare:
  Coordinator → "Can you commit?" → All Participants
  Participants → "Yes/No" (lock resources)

Phase 2 — Commit/Abort:
  If all Yes: Coordinator → "Commit" → All
  If any No:  Coordinator → "Abort" → All

Vấn đề: Blocking protocol — nếu coordinator crash → participants bị lock mãi
Giải pháp: Saga pattern (compensating transactions)
```

### Consistent Hashing

Dùng trong distributed caching (Redis Cluster), Cassandra:

```python
# Thay vì hash(key) % N (gây rehash toàn bộ khi thêm/xóa node):
# Consistent hashing → chỉ 1/N keys phải di chuyển

import hashlib

class ConsistentHashRing:
    def __init__(self, nodes, replicas=150):
        self.ring = {}
        self.sorted_keys = []
        for node in nodes:
            for i in range(replicas):
                key = self._hash(f"{node}:{i}")
                self.ring[key] = node
                self.sorted_keys.append(key)
        self.sorted_keys.sort()

    def _hash(self, key):
        return int(hashlib.md5(key.encode()).hexdigest(), 16)

    def get_node(self, key):
        h = self._hash(key)
        for k in self.sorted_keys:
            if h <= k:
                return self.ring[k]
        return self.ring[self.sorted_keys[0]]  # Wrap around
```

---

## 2. Apache Spark Tuning Nâng Cao

### 2.1 Adaptive Query Execution (AQE)

AQE tự động điều chỉnh execution plan *trong lúc chạy* dựa trên runtime statistics:

```python
spark.conf.set("spark.sql.adaptive.enabled", True)
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", True)
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", True)

# AQE tự động:
# 1. Coalesce small partitions sau shuffle
# 2. Convert Sort-Merge Join → Broadcast Join nếu phát hiện bảng nhỏ
# 3. Xử lý data skew tự động (split hot partitions)
```

### 2.2 Dynamic Partition Pruning (DPP)

```python
# DPP cho phép Spark push filter từ dimension table → fact table
# TRƯỚC DPP: scan toàn bộ fact table
# SAU DPP: chỉ scan partitions liên quan

spark.conf.set("spark.sql.optimizer.dynamicPartitionPruning.enabled", True)

# Ví dụ — DPP tự động áp dụng:
result = fact_sales.join(dim_date, "date_id") \
    .filter(dim_date.year == 2024)
# → Spark chỉ đọc partitions của fact_sales có date_id thuộc năm 2024
```

### 2.3 Diagnosing Performance với Spark UI

```
Spark UI → Stages tab:
- Input Size vs Shuffle Write: shuffle quá lớn → xem lại join strategy
- Task Duration Distribution: nếu 1 task chạy 10x lâu hơn → data skew

Key metrics cần theo dõi:
├── GC Time > 10% total time → memory pressure, tăng executor memory
├── Shuffle Spill (Memory/Disk) → không đủ memory, giảm partition size
├── Task Locality: NODE_LOCAL < RACK_LOCAL < ANY → data không ở gần compute
└── Skew: max task time >> median task time → cần repartition hoặc salting
```

### 2.4 Xử lý Data Skew — Salting

```python
import random

# Vấn đề: customer_id='VIP_001' có 80% data → 1 task chạy mãi
# Giải pháp: Salting — thêm random key để phân tán

N_SALT = 10

# Thêm salt vào fact table
fact_df = fact_df.withColumn(
    "salted_key",
    F.concat(F.col("customer_id"), F.lit("_"), (F.rand() * N_SALT).cast("int").cast("string"))
)

# Explode dimension table
dim_df = dim_df.withColumn("salt", F.explode(F.array([F.lit(i) for i in range(N_SALT)])))
dim_df = dim_df.withColumn(
    "salted_key",
    F.concat(F.col("customer_id"), F.lit("_"), F.col("salt").cast("string"))
)

# Join trên salted key
result = fact_df.join(dim_df, "salted_key")
```

### 2.5 Custom Partitioner

```python
from pyspark import RDD

class HashPartitioner:
    """Partition data bởi first character của key — để tránh skew"""
    def __init__(self, num_partitions):
        self.num_partitions = num_partitions

    def __call__(self, key):
        return hash(key[0]) % self.num_partitions

# Dùng với RDD:
rdd = spark.sparkContext.parallelize(data)
partitioned_rdd = rdd.partitionBy(
    numPartitions=10,
    partitionFunc=lambda key: hash(key[0]) % 10
)
```

---

## 3. Database Internals

### LSM Tree (Log-Structured Merge Tree)

Dùng trong: **Cassandra, RocksDB, HBase, InfluxDB**

```
Write Path (rất nhanh — sequential write):
Write → MemTable (in-memory sorted tree)
       → WAL (Write-Ahead Log, durability)
       → Khi MemTable đầy → flush → SSTable (immutable, sorted)
       → Background: Compaction (merge SSTables, remove tombstones)

Read Path (chậm hơn — phải check nhiều levels):
Read → MemTable → L0 SSTables → L1 → L2 → ...
     Bloom Filter: giảm false reads (check key tồn tại không trước)

Trade-off: Write-optimized, read amplification cao hơn B-Tree
```

### B+ Tree

Dùng trong: **PostgreSQL, MySQL, SQLite**

```
Structure:
- Internal nodes: chỉ chứa keys (routing)
- Leaf nodes: chứa cả keys lẫn values + linked list (range scan hiệu quả)

Write Path:
- Tìm vị trí → insert → nếu node đầy → split → bubble up
- Random I/O → chậm hơn LSM cho write-heavy workload

Read Path:
- O(log n) → predictable, fast
- Range scan: traverse linked list ở leaf level

Trade-off: Read-optimized, tốt cho OLTP
```

### Write-Ahead Log (WAL)

```
Tất cả DB (PostgreSQL, Kafka, etc.) đều dùng WAL cho durability:

Trước khi write data → ghi vào WAL trước
→ Nếu crash → replay WAL để recover
→ Kafka log IS the WAL (append-only log = source of truth)

PostgreSQL WAL → Debezium CDC → Kafka → Data Lake
```

---

## ✅ Checklist

- [ ] Giải thích CAP Theorem và trade-offs
- [ ] Mô tả Raft leader election
- [ ] Hiểu 2PC và tại sao Saga pattern ra đời
- [ ] Implement consistent hashing đơn giản
- [ ] Enable và hiểu AQE trong Spark
- [ ] Diagnose data skew và apply salting
- [ ] Phân biệt LSM Tree vs B+ Tree — khi nào dùng cái nào
- [ ] Giải thích WAL và vai trò với CDC
