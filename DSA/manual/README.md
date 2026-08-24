# 📘 DSA — Data Structures & Algorithms Manual

> Kiến thức DSA **đủ dùng** cho Data Engineer — không cần leetcode hard, nhưng cần hiểu để viết code hiệu quả và tối ưu pipeline.

---

## 🎯 Mục Tiêu

- Hiểu các cấu trúc dữ liệu cơ bản và khi nào dùng
- Nắm Big O notation
- Biết cơ bản sorting & searching
- Ứng dụng vào SQL/Spark (join algorithms, partitioning)

---

## 📂 Cấu Trúc Folder

```
DSA/
└── manual/
    ├── README.md              ← 📘 Bạn đang ở đây
    ├── 01_big_o.md            ← Big O notation, độ phức tạp
    └── 02_data_structures.md  ← Array, HashMap, Stack, Queue, Tree
```

---

## ⚡ Big O Notation — Đo Hiệu Năng

| Big O | Tên | Ví dụ | Nhanh? |
|-------|-----|-------|--------|
| O(1) | Constant | Dict lookup, array index | ⚡ Cực nhanh |
| O(log n) | Logarithmic | Binary search | 🟢 Nhanh |
| O(n) | Linear | Loop qua list | 🟡 OK |
| O(n log n) | Linearithmic | Merge sort, Tim sort | 🟡 OK |
| O(n²) | Quadratic | Nested loops, bubble sort | 🔴 Chậm |
| O(2ⁿ) | Exponential | Brute force, recursion | 💀 Rất chậm |

## Cấu Trúc Dữ Liệu — Khi Nào Dùng?

| Structure | Lookup | Insert | Dùng khi |
|-----------|--------|--------|---------|
| **List/Array** | O(n) | O(1) append | Dữ liệu có thứ tự |
| **Dict/HashMap** | O(1) | O(1) | Key-value lookup (dùng NHIỀU nhất) |
| **Set** | O(1) | O(1) | Loại bỏ trùng lặp, membership check |
| **Stack** | O(1) top | O(1) push | LIFO (undo, backtracking) |
| **Queue** | O(1) front | O(1) enqueue | FIFO (task queue, BFS) |

## Ứng Dụng DSA Trong DE

| Concept DSA | Ứng dụng DE |
|-------------|-------------|
| HashMap/Dict | Lookup tables, deduplication |
| Sorting | ORDER BY trong SQL, Spark shuffle |
| Hash Join | SQL/Spark JOIN (hash bảng nhỏ) |
| Sort-Merge Join | SQL/Spark JOIN (data đã sorted) |
| Partitioning | Spark partitions, DB partitioning |
| Queue | Kafka topics, message queues |
| Tree (B-tree) | Database indexes |
| Graph (DAG) | Airflow DAGs, dbt lineage |

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap: `DE_Hub/roadmap/level-1-beginner/08_dsa/`
