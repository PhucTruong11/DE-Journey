# ⏱ Big O Notation — Độ phức tạp thuật toán

> Công cụ đo lường "nhanh-chậm" của thuật toán khi dữ liệu tăng lên.

---

## 1. Big O là gì?

Big O mô tả **tốc độ tăng** của thời gian/bộ nhớ khi kích thước dữ liệu (n) tăng.

> **Ẩn dụ**: Nếu bạn cần tìm 1 người trong danh bạ:
> - O(1) = Bạn biết chính xác số trang → lật đúng trang đó
> - O(log n) = Mở giữa sách, so sánh, loại nửa còn lại (Binary Search)
> - O(n) = Đọc từ đầu đến cuối lần lượt
> - O(n²) = So sánh mỗi người với tất cả người khác

---

## 2. Bảng tham chiếu nhanh

| Big O | Tên gọi | Ví dụ | Tốc độ |
|---|---|---|---|
| **O(1)** | Constant | Dict lookup, array index | ⚡ Cực nhanh |
| **O(log n)** | Logarithmic | Binary search, B-Tree lookup | 🟢 Rất nhanh |
| **O(n)** | Linear | Duyệt list, đọc file | 🟡 Chấp nhận |
| **O(n log n)** | Linearithmic | Merge sort, Spark sort | 🟡 Tốt |
| **O(n²)** | Quadratic | Nested loops, cartesian join | 🔴 Chậm |
| **O(2ⁿ)** | Exponential | Brute force combinations | 💀 Không khả thi |

---

## 3. Ứng dụng thực tế trong DE

### Tại sao Hash Join nhanh hơn Nested Loop Join?

```
Nested Loop Join = O(n × m) → 1M × 1M = 1 nghìn tỷ phép so sánh 💀
Hash Join = O(n + m)       → 1M + 1M = 2 triệu phép so sánh ⚡
```

### Tại sao dict nhanh hơn list khi lookup?

```python
# O(n) — phải duyệt cả list
users = [("user_1", "Alice"), ("user_2", "Bob"), ...]
for user_id, name in users:
    if user_id == "user_999999":  # Worst case: duyệt 999,999 lần
        break

# O(1) — truy cập trực tiếp
users = {"user_1": "Alice", "user_2": "Bob", ...}
name = users["user_999999"]  # Chỉ 1 phép tính hash
```

### Pipeline performance

```
1 triệu records:
  O(n)   → ~1 giây
  O(n²)  → ~11.5 ngày
  
Chọn đúng thuật toán = chênh lệch hàng TRIỆU lần!
```

---

## 4. Space Complexity (Bộ nhớ)

Không chỉ thời gian — bộ nhớ cũng quan trọng khi xử lý Big Data:

| Operation | Time | Space | Ghi chú |
|---|---|---|---|
| In-place sort | O(n log n) | O(1) | Tiết kiệm RAM |
| Merge sort | O(n log n) | O(n) | Cần thêm bộ nhớ |
| Hash table | O(1) lookup | O(n) | Trade memory for speed |
| Spark cache | - | O(n) | Cache = giữ data trong RAM |

> **Trong DE**: Spark OOM (Out of Memory) xảy ra khi space complexity vượt quá RAM của executor.
