# 🔍 Sorting & Searching

> Hiểu thuật toán sắp xếp và tìm kiếm — nền tảng để hiểu SQL `ORDER BY`, Spark shuffle, database index.

---

## 1. Tìm kiếm (Searching)

### Linear Search — O(n)

```python
# Duyệt từ đầu đến cuối
def linear_search(data: list, target) -> int:
    for i, item in enumerate(data):
        if item == target:
            return i
    return -1
```

### Binary Search — O(log n)

> **Điều kiện**: Data phải được **sắp xếp trước**.

```python
def binary_search(sorted_data: list, target) -> int:
    left, right = 0, len(sorted_data) - 1
    while left <= right:
        mid = (left + right) // 2
        if sorted_data[mid] == target:
            return mid
        elif sorted_data[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1
```

### So sánh tốc độ

| Kích thước data | Linear O(n) | Binary O(log n) |
|---|---|---|
| 1,000 | 1,000 phép so sánh | 10 phép so sánh |
| 1,000,000 | 1,000,000 | 20 |
| 1,000,000,000 | 1 tỷ | 30 |

> **Database Index (B-Tree)** hoạt động tương tự Binary Search — đó là lý do `WHERE id = 123` trên indexed column cực nhanh.

---

## 2. Sắp xếp (Sorting)

### Các thuật toán cần biết (khái niệm)

| Thuật toán | Time (Avg) | Space | Stable? | Ghi chú |
|---|---|---|---|---|
| **Bubble Sort** | O(n²) | O(1) | ✅ | Chỉ để hiểu khái niệm |
| **Selection Sort** | O(n²) | O(1) | ❌ | Chỉ để hiểu khái niệm |
| **Merge Sort** | O(n log n) | O(n) | ✅ | Spark external sort dùng |
| **Quick Sort** | O(n log n)* | O(log n) | ❌ | Python `sorted()` dùng |
| **Tim Sort** | O(n log n) | O(n) | ✅ | Python built-in sort |

> **Stable sort** = giữ nguyên thứ tự ban đầu của các phần tử có giá trị bằng nhau.

### Python sort — Chỉ cần dùng built-in

```python
# sorted() — trả list mới (không thay đổi gốc)
data = [3, 1, 4, 1, 5, 9, 2, 6]
sorted_data = sorted(data)           # [1, 1, 2, 3, 4, 5, 6, 9]

# .sort() — sắp xếp tại chỗ
data.sort()

# Sort dict theo value
sales = {"laptop": 500, "phone": 1200, "tablet": 300}
top_products = sorted(sales.items(), key=lambda x: x[1], reverse=True)
# [("phone", 1200), ("laptop", 500), ("tablet", 300)]

# Sort list of dicts
records = [
    {"name": "Alice", "revenue": 50000},
    {"name": "Bob", "revenue": 80000},
    {"name": "Charlie", "revenue": 30000},
]
by_revenue = sorted(records, key=lambda r: r["revenue"], reverse=True)
```

---

## 3. Ứng dụng trong Data Engineering

### SQL ORDER BY = Sorting

```sql
-- Database engine chọn thuật toán sort phù hợp
SELECT * FROM sales ORDER BY revenue DESC;

-- LIMIT + ORDER BY: database thường dùng heap/priority queue
-- (không cần sort toàn bộ, chỉ giữ top K)
SELECT * FROM sales ORDER BY revenue DESC LIMIT 10;
```

### Spark Shuffle = Distributed Sort

```
Spark sort 1TB data:
1. Chia thành partitions
2. Sort trong mỗi partition (local sort)
3. Merge kết quả (merge sort)
4. → Shuffle data giữa executors (tốn network I/O)
```

> **Spark tip**: `spark.sql.shuffle.partitions` quyết định số partitions khi sort/join → ảnh hưởng lớn đến performance.

### Database Index = Pre-sorted data

```
Không có index:  SELECT * FROM users WHERE email = '...'
                 → Full table scan O(n) — duyệt 10M rows

Có B-Tree index: SELECT * FROM users WHERE email = '...'
                 → Binary search O(log n) — chỉ 23 bước cho 10M rows
```

### Sort-Merge Join vs Hash Join

| Join Algorithm | Cách hoạt động | Khi nào dùng |
|---|---|---|
| **Nested Loop** | So sánh mọi cặp O(n×m) | Bảng rất nhỏ |
| **Sort-Merge** | Sort cả 2 bảng → merge O(n log n) | Data đã sort sẵn |
| **Hash Join** | Build hash table → probe O(n+m) | Một bảng nhỏ vừa RAM |

> Spark `EXPLAIN` sẽ cho biết engine chọn thuật toán join nào.

---

## 4. BFS & DFS (Cơ bản)

### DFS (Depth-First Search) — Đi sâu trước

```python
# Duyệt cây thư mục — DFS
import os

def find_parquet_files(directory: str) -> list[str]:
    """Tìm tất cả file .parquet trong thư mục (recursive)."""
    parquet_files = []
    for root, dirs, files in os.walk(directory):  # DFS internally
        for f in files:
            if f.endswith(".parquet"):
                parquet_files.append(os.path.join(root, f))
    return parquet_files
```

### BFS (Breadth-First Search) — Đi rộng trước

```python
# Duyệt dependency graph — BFS (topological sort)
# Airflow DAG resolution dùng BFS/topological sort
#   Task A → Task B → Task D
#   Task A → Task C → Task D
# Thứ tự thực thi: A → [B, C] (parallel) → D
```

> **Airflow** dùng topological sort (dựa trên BFS/DFS) để xác định thứ tự chạy tasks trong DAG.
