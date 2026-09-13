# MVCC và VACUUM

> PostgreSQL cho phép nhiều transaction đọc/ghi cùng lúc mà KHÔNG cần khóa bảng. Bí mật nằm ở cơ chế **MVCC** (Multi-Version Concurrency Control). Nhưng MVCC có một cái giá: dữ liệu rác (dead tuples) tích tụ nếu không dọn dẹp.

## 1. MVCC Là Gì?

Khi bạn UPDATE 1 dòng, PostgreSQL **KHÔNG sửa dòng cũ**. Thay vào đó, nó:
1. Đánh dấu dòng cũ là "đã chết" (dead tuple).
2. Tạo một bản sao MỚI (live tuple) với giá trị mới.

```
-- Bạn chạy:
UPDATE users SET name = 'Bob' WHERE id = 1;

-- Bên trong PostgreSQL:
Page X:
  Tuple v1: {id=1, name='Alice', xmax=100}   ← Đánh dấu "chết" (xmax = transaction hiện tại)
  Tuple v2: {id=1, name='Bob',   xmin=100}   ← Bản mới (xmin = transaction hiện tại)
```

**Tại sao làm vậy?**
- Trong lúc Transaction A đang UPDATE, Transaction B đang SELECT cùng bảng. Nhờ MVCC, Transaction B vẫn thấy dòng CŨ (Alice) vì nó bắt đầu trước khi Transaction A commit. Không cần chờ đợi, không bị khóa (lock).

### Trường hệ thống quan trọng (System Columns)

Mỗi dòng (tuple) trong PostgreSQL có các trường ẩn:

| Trường | Ý nghĩa |
|--------|---------|
| `xmin` | Transaction ID đã INSERT dòng này |
| `xmax` | Transaction ID đã DELETE/UPDATE dòng này (0 = dòng còn sống) |
| `ctid` | Vị trí vật lý của dòng trong bảng (page number, offset) |

```sql
-- Xem các trường hệ thống (chỉ để debug, không dùng trong production)
SELECT ctid, xmin, xmax, * FROM users;
```

## 2. Vấn Đề: Table Bloat (Phình bảng)

Vì dòng cũ không bị xóa ngay, nên sau hàng triệu lần UPDATE/DELETE, bảng sẽ chứa cực nhiều dead tuples. Hậu quả:
- **Dung lượng đĩa tăng vọt:** Bảng 1GB dữ liệu thực có thể chiếm 5GB trên đĩa.
- **Query chậm đi:** Seq Scan phải duyệt qua cả dead tuples (dù không trả về chúng).
- **Index phình to:** Index cũng trỏ đến cả dead tuples.

## 3. VACUUM — Cơ Chế Dọn Rác

VACUUM là process dọn dẹp các dead tuples, giải phóng không gian để tái sử dụng.

### VACUUM thường (Lazy VACUUM)
```sql
VACUUM users;
```
- Đánh dấu không gian của dead tuples là "có thể tái sử dụng" cho các INSERT tương lai.
- **KHÔNG trả lại dung lượng cho hệ điều hành** (file vẫn giữ nguyên kích thước).
- Chạy nhanh, không khóa bảng.

### VACUUM FULL
```sql
VACUUM FULL users;
```
- Viết lại toàn bộ bảng thành file mới, chỉ chứa live tuples.
- **CÓ trả lại dung lượng cho hệ điều hành.**
- **KHÓA TOÀN BỘ BẢNG** trong quá trình chạy (không ai đọc/ghi được). Cực kỳ nguy hiểm trên Production.

### Autovacuum (Tự động dọn rác)
PostgreSQL có process `autovacuum` chạy nền, tự động VACUUM khi phát hiện bảng có quá nhiều dead tuples.

```sql
-- Xem cấu hình autovacuum hiện tại
SHOW autovacuum;
SHOW autovacuum_vacuum_threshold;       -- Mặc định: 50 (dead tuples tối thiểu)
SHOW autovacuum_vacuum_scale_factor;    -- Mặc định: 0.2 (20% tổng bảng)

-- Công thức kích hoạt Autovacuum:
-- dead_tuples > autovacuum_vacuum_threshold + autovacuum_vacuum_scale_factor * tổng_số_dòng
-- Ví dụ: Bảng 10,000 dòng → Autovacuum kích hoạt khi dead_tuples > 50 + 0.2 * 10000 = 2050
```

### Kiểm tra tình trạng dead tuples

```sql
-- Xem số dead tuples và lần vacuum gần nhất
SELECT
    relname AS ten_bang,
    n_live_tup AS dong_song,
    n_dead_tup AS dong_chet,
    ROUND(n_dead_tup::numeric / NULLIF(n_live_tup, 0) * 100, 2) AS phan_tram_rac,
    last_vacuum,
    last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC;
```

## 4. WAL — Write-Ahead Log (Nhật Ký Ghi Trước)

Trước khi ghi dữ liệu thật sự xuống đĩa, PostgreSQL ghi thao tác đó vào WAL trước. Nếu server crash giữa chừng, khi khởi động lại, PostgreSQL đọc WAL và "replay" (phát lại) các thao tác chưa hoàn tất để đảm bảo dữ liệu không bị mất.

```
Transaction COMMIT
     ↓
[1] Ghi vào WAL Buffer → [2] Flush WAL xuống đĩa (pg_wal/) → [3] Xác nhận COMMIT cho client
     ↓ (Sau đó, Background Writer sẽ ghi dữ liệu thật từ Shared Buffers xuống đĩa khi rảnh)
```

**Ứng dụng WAL trong DE:**
- **Replication (Nhân bản):** Gửi WAL từ server chính sang server phụ (Standby) để tạo bản sao real-time (Streaming Replication).
- **Point-in-Time Recovery (PITR):** Khôi phục dữ liệu về đúng 1 thời điểm trong quá khứ bằng cách replay WAL.
- **Change Data Capture (CDC):** Các công cụ như Debezium đọc WAL để biết dữ liệu nào vừa thay đổi, rồi stream sang Kafka. Đây là kỹ thuật cực kỳ quan trọng trong Data Pipeline thời gian thực.
