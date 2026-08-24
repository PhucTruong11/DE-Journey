# 🗂️ Hash Map (Dict) & Set

> Hai cấu trúc dữ liệu mạnh nhất của Python — chìa khóa cho performance.

---

## 1. Hash Map (Dictionary)

### Cách hoạt động

```
Key "alice" → hash("alice") → 4827361 → index 3 → Value "Alice Nguyen"
```

1. Key được chuyển qua **hash function** → ra một số nguyên
2. Số nguyên đó map vào **index** trong mảng nội bộ
3. Truy cập trực tiếp O(1) — không cần duyệt

### Độ phức tạp

| Operation | Time | Giải thích |
|---|---|---|
| `dict[key]` — Truy cập | O(1) | Hash → index |
| `dict[key] = value` — Thêm/sửa | O(1) | |
| `key in dict` — Kiểm tra tồn tại | O(1) | Khác với list O(n) |
| `del dict[key]` — Xóa | O(1) | |
| `len(dict)` | O(1) | |
| Duyệt tất cả | O(n) | |

---

## 2. Set

Set = Dict **chỉ có key, không có value**. Dùng khi cần:
- Loại bỏ trùng lặp
- Kiểm tra membership nhanh O(1)
- Phép toán tập hợp (union, intersection, difference)

```python
# Loại bỏ duplicate — cực phổ biến trong DE
raw_ids = [1, 2, 3, 2, 1, 4, 3, 5]
unique_ids = set(raw_ids)  # {1, 2, 3, 4, 5}

# Kiểm tra tồn tại — O(1) thay vì O(n)
processed_ids = {1001, 1002, 1003, 1004}
if new_id in processed_ids:  # Instant! Không duyệt
    print("Already processed")
```

### Phép toán tập hợp

```python
set_a = {1, 2, 3, 4, 5}
set_b = {4, 5, 6, 7, 8}

set_a | set_b   # Union:        {1, 2, 3, 4, 5, 6, 7, 8}
set_a & set_b   # Intersection: {4, 5}
set_a - set_b   # Difference:   {1, 2, 3}
set_a ^ set_b   # Symmetric:    {1, 2, 3, 6, 7, 8}
```

---

## 3. Ứng dụng trong Data Engineering

### Deduplication trong Pipeline

```python
def deduplicate_records(records: list[dict], key: str) -> list[dict]:
    """Loại bỏ records trùng dựa trên key field."""
    seen = set()
    unique = []
    for record in records:
        record_key = record[key]
        if record_key not in seen:  # O(1) lookup
            seen.add(record_key)
            unique.append(record)
    return unique

# 1M records → chỉ giữ unique user_id
clean_data = deduplicate_records(raw_data, key="user_id")
```

### Lookup Table — Thay thế JOIN trong Python

```python
# Thay vì nested loop O(n×m)
# Dùng dict lookup O(n+m)

# Build lookup dict từ dimension table
product_names = {
    row["product_id"]: row["product_name"]
    for row in product_table
}

# Enrich fact records — O(1) per lookup
for order in orders:
    order["product_name"] = product_names.get(
        order["product_id"], "Unknown"
    )
```

### Tracking processed IDs (Idempotency)

```python
# Đọc IDs đã xử lý từ database/file
processed = set(db.query("SELECT id FROM processed_records"))

# Chỉ xử lý records mới
new_records = [r for r in incoming if r["id"] not in processed]

# → Đảm bảo pipeline chạy lại không duplicate (idempotent)
```

### So sánh data giữa 2 sources

```python
# Tìm records có trong source A nhưng thiếu trong source B
ids_source_a = set(r["id"] for r in source_a_data)
ids_source_b = set(r["id"] for r in source_b_data)

missing = ids_source_a - ids_source_b
extra = ids_source_b - ids_source_a
print(f"Missing: {len(missing)}, Extra: {len(extra)}")
```

---

## 4. Dict vs List — Khi nào dùng cái nào?

| Tiêu chí | List | Dict | Set |
|---|---|---|---|
| **Thứ tự** | Có | Có (Python 3.7+) | Không |
| **Truy cập** | Index O(1) | Key O(1) | N/A |
| **Tìm kiếm** | O(n) | O(1) | O(1) |
| **Duplicate** | Cho phép | Key unique | Unique |
| **Dùng khi** | Iterate tuần tự | Key-value lookup | Membership test |

> **Quy tắc**: Nếu bạn viết `for x in list: if x == target` → **chuyển sang dict/set**.
