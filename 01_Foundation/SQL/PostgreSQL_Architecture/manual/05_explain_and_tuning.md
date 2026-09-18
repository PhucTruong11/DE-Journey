# EXPLAIN ANALYZE & Chiến Lược Tối Ưu Query

> Nếu kiến trúc PostgreSQL là phần "lý thuyết", thì EXPLAIN ANALYZE là phần "thực chiến". Đây là công cụ số 1 để bạn biết tại sao query chạy chậm và sửa nó như thế nào.

## 1. Cú Pháp Cơ Bản

```sql
-- EXPLAIN: Chỉ hiển thị KẾ HOẠCH (không chạy query thật)
EXPLAIN SELECT * FROM users WHERE age > 25;

-- EXPLAIN ANALYZE: Chạy query THẬT và đo thời gian thực tế
EXPLAIN ANALYZE SELECT * FROM users WHERE age > 25;

-- EXPLAIN với chi tiết tối đa:
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM users WHERE age > 25;
```

## 2. Đọc Hiểu Output

```
Seq Scan on users  (cost=0.00..1520.00 rows=5000 width=72) (actual time=0.015..12.345 rows=4800 loops=1)
  Filter: (age > 25)
  Rows Removed by Filter: 5200
Planning Time: 0.085 ms
Execution Time: 15.432 ms
```

| Thành phần | Ý nghĩa |
|-----------|---------|
| **Seq Scan** | Kiểu quét: Duyệt tuần tự toàn bộ bảng (không dùng index) |
| **cost=0.00..1520.00** | Chi phí ước tính (đơn vị trừu tượng, không phải giây). Số đầu = startup cost, số sau = total cost |
| **rows=5000** | Planner ước tính sẽ trả về 5000 dòng |
| **actual rows=4800** | Thực tế trả về 4800 dòng (nếu lệch nhiều so với ước tính → statistics cần cập nhật) |
| **Rows Removed by Filter: 5200** | 5200 dòng bị loại bởi điều kiện WHERE |
| **Planning Time** | Thời gian Planner lập kế hoạch |
| **Execution Time** | Thời gian thực thi thật |

## 3. Các Kiểu Scan (Quét) Phổ Biến

### Seq Scan (Sequential Scan)
Đọc toàn bộ bảng từ đầu đến cuối. PostgreSQL chọn Seq Scan khi:
- Bảng nhỏ.
- Không có index phù hợp.
- Query lấy quá nhiều dòng (ví dụ: >20% tổng bảng, dùng index lại chậm hơn).

### Index Scan
Dùng index để tìm đúng vị trí dòng cần đọc, rồi quay lại bảng gốc (heap) để lấy dữ liệu đầy đủ.

```
Index Scan using idx_users_age on users  (cost=0.29..8.50 rows=50 width=72)
  Index Cond: (age > 25)
```

### Index Only Scan
Tất cả các cột cần thiết đều nằm trong index, không cần quay lại bảng gốc. Nhanh nhất.

```
Index Only Scan using idx_users_age_cover on users  (cost=0.29..5.20 rows=50 width=40)
  Index Cond: (age > 25)
  Heap Fetches: 0    ← Không cần đọc heap, tuyệt vời!
```

### Bitmap Scan
Kết hợp giữa Seq Scan và Index Scan. PostgreSQL dùng khi kết quả trả về từ index khá nhiều dòng nhưng chưa đến mức Seq Scan.

```
Bitmap Heap Scan on users
  Recheck Cond: (age > 25)
  -> Bitmap Index Scan on idx_users_age
       Index Cond: (age > 25)
```

## 4. Các Kiểu JOIN Trong EXPLAIN

| Kiểu | Khi nào dùng | Đặc điểm |
|------|-------------|-----------|
| **Nested Loop** | Bảng bên trong nhỏ, có index | Nhanh cho kết quả ít dòng |
| **Hash Join** | Không có index, bảng vừa | Tạo hash table từ bảng nhỏ, tra cứu bảng lớn |
| **Merge Join** | Cả 2 bảng đã được sắp xếp (sorted) | Hiệu quả khi dữ liệu đã có thứ tự |

```
-- Ví dụ: Hash Join
Hash Join  (cost=100..500 rows=1000 width=80)
  Hash Cond: (o.customer_id = c.customer_id)
  -> Seq Scan on orders o
  -> Hash
       -> Seq Scan on customers c
```

## 5. Checklist Tối Ưu Query Cho Data Engineer

### Bước 1: Chạy EXPLAIN ANALYZE
```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
```

### Bước 2: Kiểm tra các dấu hiệu xấu

| Dấu hiệu | Vấn đề | Giải pháp |
|-----------|--------|-----------|
| `Seq Scan` trên bảng lớn | Thiếu index | Tạo index trên cột WHERE/JOIN |
| `rows=1000` nhưng `actual rows=500000` | Statistics lỗi thời | Chạy `ANALYZE table_name;` |
| `Sort Method: external merge Disk` | work_mem quá nhỏ | Tăng `work_mem` |
| `Heap Fetches: 50000` trong Index Only Scan | Nhiều dead tuples | Chạy `VACUUM table_name;` |
| `Nested Loop` trên 2 bảng lớn | Planner chọn sai | Kiểm tra statistics, xem xét thêm index |

### Bước 3: Các lệnh tối ưu phổ biến

```sql
-- Cập nhật statistics cho Planner
ANALYZE users;

-- Dọn dead tuples
VACUUM users;

-- Xem kích thước bảng và index
SELECT
    relname,
    pg_size_pretty(pg_total_relation_size(relid)) AS tong_kich_thuoc,
    pg_size_pretty(pg_relation_size(relid)) AS kich_thuoc_bang,
    pg_size_pretty(pg_indexes_size(relid)) AS kich_thuoc_index
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

-- Xem các index không được sử dụng (nên xóa để tiết kiệm)
SELECT
    indexrelname AS ten_index,
    idx_scan AS so_lan_dung,
    pg_size_pretty(pg_relation_size(indexrelid)) AS kich_thuoc
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;
```

## 6. Cấu Hình PostgreSQL Quan Trọng Cho Performance

```sql
-- Xem cấu hình hiện tại
SHOW shared_buffers;       -- Cache chính (khuyên: 25% RAM)
SHOW work_mem;             -- RAM cho sort/hash mỗi query (khuyên: 64MB-256MB tùy workload)
SHOW effective_cache_size; -- Ước tính tổng cache OS + PG (khuyên: 50-75% RAM)
SHOW random_page_cost;     -- Chi phí đọc random (SSD nên đặt 1.1, HDD để mặc định 4)
```

| Tham số | Mặc định | Khuyến nghị (Server 16GB RAM) | Ý nghĩa |
|---------|----------|-------------------------------|---------|
| `shared_buffers` | 128MB | 4GB (25% RAM) | Vùng cache chính |
| `work_mem` | 4MB | 64-256MB | RAM cho sort/hash |
| `maintenance_work_mem` | 64MB | 512MB-1GB | RAM cho VACUUM, CREATE INDEX |
| `effective_cache_size` | 4GB | 12GB (75% RAM) | Gợi ý cho Planner về tổng cache |
| `random_page_cost` | 4.0 | 1.1 (nếu dùng SSD) | Ảnh hưởng Planner chọn Index Scan |
