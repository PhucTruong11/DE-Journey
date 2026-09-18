## 1. Cơ bản — Python Fundamentals

### 1.1 Cài đặt & Setup

- Cài Python 3.10+ (khuyên dùng 3.11 hoặc 3.12)
- IDE/Editor: **VS Code** (khuyên dùng) hoặc PyCharm
- Terminal / Command Line cơ bản
- Chạy file `.py` và interactive mode (`python -i`)

### 1.2 Kiểu dữ liệu (Data Types)

```python
# Primitive types
name = "Data Engineer"      # str
age = 25                     # int
salary = 75000.50            # float
is_active = True             # bool

# Collections
skills = ["Python", "SQL", "Spark"]          # list (mutable, ordered)
config = ("host", 5432)                       # tuple (immutable, ordered)
unique_ids = {1, 2, 3, 4}                     # set (unique, unordered)
employee = {"name": "An", "role": "DE"}       # dict (key-value pairs)
```

**⚠️ Lưu ý quan trọng:**
- Hiểu rõ sự khác biệt giữa **mutable** (list, dict, set) và **immutable** (str, int, tuple)
- `dict` giữ thứ tự insertion từ Python 3.7+
- Dùng `set` khi cần kiểm tra membership nhanh (O(1) vs O(n) cho list)

### 1.3 Control Flow

```python
# If-elif-else
if status == "active":
    process_data()
elif status == "pending":
    queue_data()
else:
    log_error()

# For loop
for item in data_list:
    transform(item)

# While loop
while not queue.empty():
    record = queue.get()
    process(record)

# Match-case (Python 3.10+) — giống switch-case
match file_type:
    case "csv":
        read_csv(path)
    case "json":
        read_json(path)
    case _:
        raise ValueError(f"Unsupported: {file_type}")
```

### 1.4 Functions

```python
# Basic function
def extract_data(source: str, limit: int = 100) -> list:
    """Extract data from source with optional limit."""
    data = fetch_from_source(source)
    return data[:limit]

# Lambda (anonymous function)
clean_name = lambda x: x.strip().lower()

# *args và **kwargs
def create_pipeline(*steps, **config):
    for step in steps:
        step.run(**config)
```

**⚠️ Lưu ý:**
- Luôn dùng **type hints** — giúp code dễ đọc và IDE hỗ trợ tốt hơn
- Viết **docstring** cho mọi function
- Tránh dùng mutable default arguments: `def f(data=[])` ❌ → `def f(data=None)` ✅

### 1.5 List Comprehension & Generator

```python
# List comprehension — tạo list mới từ list cũ
cleaned = [row.strip() for row in raw_data if row]

# Dict comprehension
column_types = {col: dtype for col, dtype in zip(columns, types)}

# Generator — tiết kiệm memory, xử lý lazy
def read_large_file(path):
    with open(path) as f:
        for line in f:
            yield line.strip()

# Generator expression
total = sum(len(row) for row in data)
```

**⚠️ Lưu ý:**
- **Generator** rất quan trọng cho DE — khi xử lý file lớn, KHÔNG load toàn bộ vào memory
- Dùng generator khi data lớn, list comprehension khi data nhỏ

---
