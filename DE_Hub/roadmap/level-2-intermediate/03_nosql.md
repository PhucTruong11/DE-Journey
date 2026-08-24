# 📦 NoSQL Databases

> Level: **Intermediate** | Thời gian gợi ý: **2 tuần**

---

## 📌 Khi nào dùng NoSQL?

- Data **không có schema cố định** (semi-structured, unstructured)
- Cần **horizontal scaling** (thêm servers thay vì upgrade server)
- Cần **high throughput** read/write
- Use case cụ thể: caching, time-series, graph, document storage

---

## 1. SQL vs NoSQL

| | SQL (RDBMS) | NoSQL |
|---|---|---|
| **Schema** | Fixed, predefined | Flexible, dynamic |
| **Scaling** | Vertical (scale up) | Horizontal (scale out) |
| **ACID** | ✅ Full | Partial (tunable) |
| **Joins** | ✅ Powerful | ❌ Limited/None |
| **Best for** | Structured, relational data | High volume, flexible schema |

### CAP Theorem

Một distributed system chỉ có thể đạt **2 trong 3**:

| Property | Mô tả |
|---|---|
| **Consistency** | Mọi node đọc cùng data mới nhất |
| **Availability** | Mọi request đều nhận response |
| **Partition Tolerance** | Hệ thống hoạt động dù network partition |

```
         Consistency
            /\
           /  \
     CP   /    \   CA
         /      \
        /________\
  Partition    Availability
  Tolerance
       AP
```

- **CP**: MongoDB, Redis → ưu tiên consistency
- **AP**: Cassandra, DynamoDB → ưu tiên availability
- **CA**: Traditional RDBMS (single node)

---

## 2. Document Database — MongoDB

### Khi nào dùng?
- Data có **nested structure** (JSON-like)
- Schema **thay đổi thường xuyên**
- Ví dụ: user profiles, product catalogs, content management

### Cơ bản

```python
from pymongo import MongoClient

# Connect
client = MongoClient("mongodb://localhost:27017")
db = client["ecommerce"]
collection = db["products"]

# INSERT
collection.insert_one({
    "name": "Laptop Pro",
    "price": 1200,
    "category": "Electronics",
    "specs": {"ram": "16GB", "storage": "512GB SSD"},
    "tags": ["laptop", "pro", "2024"]
})

# FIND (SELECT)
# Tất cả electronics
products = collection.find({"category": "Electronics"})

# Filter phức tạp
expensive = collection.find({
    "price": {"$gt": 1000},
    "specs.ram": "16GB"
})

# Projection (chọn fields)
names = collection.find({}, {"name": 1, "price": 1, "_id": 0})

# AGGREGATE (GROUP BY equivalent)
pipeline = [
    {"$match": {"category": "Electronics"}},
    {"$group": {
        "_id": "$brand",
        "avg_price": {"$avg": "$price"},
        "count": {"$sum": 1}
    }},
    {"$sort": {"avg_price": -1}}
]
results = collection.aggregate(pipeline)

# UPDATE
collection.update_one(
    {"name": "Laptop Pro"},
    {"$set": {"price": 1100}, "$push": {"tags": "sale"}}
)

# INDEX
collection.create_index("category")
collection.create_index([("category", 1), ("price", -1)])
```

---

## 3. Key-Value Store — Redis

### Khi nào dùng?
- **Caching** (cache query results, API responses)
- **Session storage**
- Cần **microsecond latency**
- Rate limiting, leaderboards, queues

```python
import redis
import json

r = redis.Redis(host="localhost", port=6379, db=0)

# String
r.set("user:1001:name", "An Nguyen")
r.get("user:1001:name")  # b'An Nguyen'

# String with TTL (cache)
r.setex("api:cache:users", 3600, json.dumps(user_data))  # Expire in 1h

# Hash (like a dict)
r.hset("user:1001", mapping={
    "name": "An",
    "email": "an@test.com",
    "role": "engineer"
})
r.hget("user:1001", "name")
r.hgetall("user:1001")

# List (queue)
r.lpush("task_queue", "task_1", "task_2")
task = r.rpop("task_queue")  # FIFO

# Set
r.sadd("active_users", "user:1001", "user:1002")
r.sismember("active_users", "user:1001")  # True

# Sorted Set (leaderboard)
r.zadd("scores", {"player_a": 100, "player_b": 85})
r.zrevrange("scores", 0, 9, withscores=True)  # Top 10
```

### Redis cho Data Engineering
```python
# Cache pattern cho pipeline
def get_user_data(user_id):
    cache_key = f"user:{user_id}"
    cached = r.get(cache_key)

    if cached:
        return json.loads(cached)

    # Cache miss → query database
    data = query_database(user_id)
    r.setex(cache_key, 3600, json.dumps(data))
    return data
```

---

## 4. Column-family — Apache Cassandra

### Khi nào dùng?
- **Time-series data** (IoT sensors, logs, metrics)
- **Write-heavy** workloads
- Cần **high availability** across regions
- Data volumes: TB → PB

### Đặc điểm
- No single point of failure (peer-to-peer)
- Linear scalability
- Tunable consistency
- Query-driven modeling (thiết kế table theo query)

```sql
-- CQL (Cassandra Query Language)
CREATE KEYSPACE iot_data
WITH replication = {
    'class': 'SimpleStrategy',
    'replication_factor': 3
};

-- Table design theo query pattern
CREATE TABLE sensor_readings (
    sensor_id    TEXT,
    reading_date DATE,
    reading_time TIMESTAMP,
    temperature  DOUBLE,
    humidity     DOUBLE,
    PRIMARY KEY ((sensor_id, reading_date), reading_time)
) WITH CLUSTERING ORDER BY (reading_time DESC);

-- Query hiệu quả (theo partition key)
SELECT * FROM sensor_readings
WHERE sensor_id = 'sensor_001'
  AND reading_date = '2024-01-15'
  AND reading_time >= '2024-01-15 08:00:00';
```

**⚠️ Lưu ý:** Cassandra thiết kế **query-first** — biết trước sẽ query gì rồi mới thiết kế table.

---

## 5. Graph Database — Neo4j (Giới thiệu)

### Khi nào dùng?
- **Relationship-heavy** data
- Social networks, recommendation engines
- Fraud detection, knowledge graphs

```cypher
// Cypher Query Language
// Tạo nodes
CREATE (a:Person {name: 'An', age: 25})
CREATE (b:Person {name: 'Binh', age: 28})
CREATE (a)-[:FRIENDS_WITH {since: 2020}]->(b)

// Query
MATCH (p:Person)-[:FRIENDS_WITH]->(friend)
WHERE p.name = 'An'
RETURN friend.name, friend.age
```

---

## 6. Chọn Database nào?

| Yêu cầu | Database | Lý do |
|---|---|---|
| Structured + ACID | PostgreSQL | Reliable, full SQL |
| Flexible schema | MongoDB | Document model |
| Caching / Fast lookup | Redis | In-memory, microseconds |
| Time-series / IoT | Cassandra / TimescaleDB | Write-optimized |
| Relationships | Neo4j | Graph traversal |
| Full-text search | Elasticsearch | Inverted index |
| Wide column, big data | HBase / Cassandra | Horizontal scaling |

---

## ✅ Checklist

- [ ] Hiểu SQL vs NoSQL trade-offs
- [ ] Hiểu CAP Theorem
- [ ] Sử dụng MongoDB CRUD + Aggregation
- [ ] Sử dụng Redis cho caching
- [ ] Hiểu Cassandra data modeling (query-first)
- [ ] Biết khi nào chọn database nào
