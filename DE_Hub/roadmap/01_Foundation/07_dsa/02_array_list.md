# 📦 Array & List

> Cấu trúc dữ liệu cơ bản nhất — nền tảng của mọi data processing.

---

## 1. Array vs List trong Python

Python không có "array" kiểu C/Java. `list` trong Python là **dynamic array**.

```python
# Python list = dynamic array (có thể thay đổi kích thước)
data = [1, 2, 3, 4, 5]

# Thêm phần tử — O(1) amortized
data.append(6)

# Truy cập theo index — O(1)
item = data[3]  # → 4

# Tìm kiếm — O(n)
if 5 in data:   # Phải duyệt qua list
    print("Found")

# Xóa phần tử — O(n) (phải dịch các phần tử)
data.remove(3)
```

### Bảng độ phức tạp

| Operation | Time | Giải thích |
|---|---|---|
| `list[i]` — Truy cập | O(1) | Index trực tiếp |
| `list.append(x)` — Thêm cuối | O(1)* | Amortized |
| `list.insert(0, x)` — Thêm đầu | O(n) | Dịch tất cả phần tử |
| `x in list` — Tìm kiếm | O(n) | Duyệt tuần tự |
| `list.pop()` — Xóa cuối | O(1) | |
| `list.pop(0)` — Xóa đầu | O(n) | Dịch tất cả phần tử |
| `len(list)` | O(1) | Python track sẵn |

---

## 2. Khi nào dùng List?

### ✅ Nên dùng khi:
- Cần giữ **thứ tự** phần tử
- Truy cập theo **index** thường xuyên
- Dữ liệu cần **iterate** tuần tự (đọc file, xử lý batch)

### ❌ Không nên dùng khi:
- Cần **tìm kiếm nhanh** → dùng `set` hoặc `dict`
- Cần **thêm/xóa đầu** thường xuyên → dùng `collections.deque`
- Dữ liệu rất lớn cần tính toán → dùng `numpy.array`

---

## 3. Ứng dụng trong Data Engineering

### List Comprehension — Cách DE hay dùng

```python
# Transform data — rất phổ biến trong pipeline
raw_records = [{"name": " Alice ", "age": "30"}, {"name": "Bob  ", "age": "25"}]

# Clean data
cleaned = [
    {"name": r["name"].strip(), "age": int(r["age"])}
    for r in raw_records
]
```

### Chunking — Chia data thành batches

```python
def chunk_list(data: list, chunk_size: int):
    """Chia list thành các batch nhỏ — dùng khi bulk insert vào DB."""
    for i in range(0, len(data), chunk_size):
        yield data[i:i + chunk_size]

# Insert 1M records theo batch 10K
records = list(range(1_000_000))
for batch in chunk_list(records, 10_000):
    db.bulk_insert(batch)
```

### List vs numpy array (Performance)

```python
import numpy as np

# List — chậm với numerical operations
py_list = list(range(1_000_000))
result = [x * 2 for x in py_list]  # ~150ms

# numpy — nhanh gấp 50-100x
np_array = np.arange(1_000_000)
result = np_array * 2               # ~2ms
```

> **Trong DE**: Dùng `list` cho data pipeline logic, dùng `numpy`/`pandas` cho số liệu lớn.
