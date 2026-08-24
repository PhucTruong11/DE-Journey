# 🧠 Data Structures & Algorithms — Cơ bản cho Data Engineer

> Hiểu cấu trúc dữ liệu giúp viết code hiệu quả hơn, tối ưu pipeline tốt hơn.

---

## 📋 Mục lục

| # | Chủ đề | File |
|---|---|---|
| 1 | Big O Notation & Độ phức tạp | [01_big_o_notation.md](01_big_o_notation.md) |
| 2 | Array & List | [02_array_list.md](02_array_list.md) |
| 3 | Hash Map & Set | [03_hash_map_set.md](03_hash_map_set.md) |
| 4 | Stack & Queue | [04_stack_queue.md](04_stack_queue.md) |
| 5 | Sorting & Searching | [05_sorting_searching.md](05_sorting_searching.md) |
| 6 | Ứng dụng DSA trong Data Engineering | [06_dsa_trong_de.md](06_dsa_trong_de.md) |

## 🔗 Bài tập thực hành

Xem code practice tại: [practice/dsa/](../../../practice/dsa/)

---

## 💡 Tại sao DE cần học DSA?

Data Engineer không cần giải LeetCode Hard, nhưng **cần hiểu bản chất** để:

- **Chọn đúng cấu trúc dữ liệu** khi viết pipeline (dict vs list, set vs list)
- **Hiểu tại sao** Hash Join nhanh hơn Nested Loop Join trong SQL/Spark
- **Tối ưu performance** — biết O(n²) vs O(n log n) giúp pipeline xử lý hàng triệu record nhanh gấp 100x
- **Hiểu internals** của các tools: Kafka dùng Log (append-only), Database dùng B-Tree/LSM-Tree
