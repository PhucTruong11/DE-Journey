# Index Chuyên Sâu Trong PostgreSQL

> Index giống như mục lục cuối sách. Thay vì lật 1000 trang để tìm chữ "Kafka", bạn tra mục lục → trang 342. PostgreSQL cũng vậy.

## 1. Các Loại Index

### B-tree (Mặc định)
- PostgreSQL tạo B-tree khi bạn chạy `CREATE INDEX` mà không chỉ định loại.
- Hỗ trợ: `=`, `<`, `>`, `<=`, `>=`, `BETWEEN`, `IN`, `IS NULL`, `LIKE 'abc%'` (chỉ prefix).
- Phù hợp cho hầu hết trường hợp.

```sql
CREATE INDEX idx_users_age ON users(age);
-- Tương đương với:
CREATE INDEX idx_users_age ON users USING btree(age);
```

### Hash Index
- CHỈ hỗ trợ phép so sánh `=` (bằng).
- Nhanh hơn B-tree một chút cho phép `=`, nhưng không hỗ trợ range query (`>`, `<`).
- Trước PostgreSQL 10, Hash Index không được ghi WAL (không an toàn khi crash). Từ PG10 trở đi đã an toàn.

```sql
CREATE INDEX idx_users_email ON users USING hash(email);
-- Chi phùi hợp khi bạn CHỈ query: WHERE email = 'abc@example.com'
```

### GIN (Generalized Inverted Index)
- Dùng cho dữ liệu có nhiều giá trị trong 1 cột: **JSONB**, **Array**, **Full-text search**.
- Cực mạnh khi bạn cần tìm kiếm BÊN TRONG một cột JSON hoặc mảng.

```sql
-- Index trên cột JSONB
CREATE INDEX idx_products_tags ON products USING gin(tags);

-- Giờ query này sẽ cực nhanh:
SELECT * FROM products WHERE tags @> '{"color": "red"}';
```

### GiST (Generalized Search Tree)
- Dùng cho dữ liệu không gian (Geometry/Geography), range types, full-text search.
- Phổ biến trong ứng dụng bản đồ (PostGIS).

```sql
-- Index cho tìm kiếm theo vị trí địa lý
CREATE INDEX idx_locations_geom ON locations USING gist(geom);
```

### BRIN (Block Range Index)
- Dùng cho các bảng CỰC LỚN mà dữ liệu được sắp xếp tự nhiên theo thời gian (ví dụ: bảng log, bảng event).
- Kích thước index cực nhỏ (chỉ lưu giá trị min/max của từng block).
- Hoàn hảo cho Data Engineering khi bảng có hàng trăm triệu dòng được INSERT theo thứ tự thời gian.

```sql
-- Bảng event_logs có 500 triệu dòng, INSERT theo thời gian
CREATE INDEX idx_events_time ON event_logs USING brin(created_at);

-- Kích thước B-tree index trên 500M dòng: ~10GB
-- Kích thước BRIN index trên 500M dòng:  ~1MB (cực nhỏ!)
```

## 2. Bảng So Sánh Nhanh

| Loại Index | Khi nào dùng | Phép toán hỗ trợ | Kích thước |
|------------|-------------|-------------------|------------|
| **B-tree** | Mặc định, phù hợp hầu hết | `=`, `<`, `>`, `BETWEEN`, `LIKE 'abc%'` | Trung bình |
| **Hash** | Chỉ so sánh bằng (=) | `=` | Nhỏ hơn B-tree |
| **GIN** | JSONB, Array, Full-text | `@>`, `<@`, `&&`, `@@` | Lớn (chỉ mục đảo ngược) |
| **GiST** | Dữ liệu không gian, range | `<<`, `>>`, `@>`, `&&` | Trung bình |
| **BRIN** | Bảng cực lớn, dữ liệu có thứ tự tự nhiên | `<`, `>`, `=` | Cực nhỏ |

## 3. Partial Index và Expression Index

### Partial Index (Index có điều kiện)
Chỉ index một phần dữ liệu của bảng. Giảm kích thước index, tăng tốc query.

```sql
-- Chỉ index các đơn hàng đang ở trạng thái 'pending' (chiếm 5% bảng)
-- Thay vì index toàn bộ 10 triệu dòng
CREATE INDEX idx_orders_pending ON orders(created_at)
WHERE status = 'pending';

-- Query này sẽ dùng Partial Index:
SELECT * FROM orders WHERE status = 'pending' AND created_at > '2026-01-01';
```

### Expression Index (Index trên biểu thức)
Index kết quả của một hàm hoặc phép tính.

```sql
-- Index trên LOWER(email) để tìm kiếm case-insensitive
CREATE INDEX idx_users_email_lower ON users(LOWER(email));

-- Query này sẽ dùng Expression Index:
SELECT * FROM users WHERE LOWER(email) = 'bob@example.com';
```

## 4. Covering Index (INCLUDE)

Cho phép index chứa thêm các cột phụ, giúp PostgreSQL trả kết quả chỉ từ index mà không cần đọc bảng gốc (Index-Only Scan).

```sql
-- Bạn thường xuyên chạy query:
SELECT name, email FROM users WHERE age > 25;

-- Tạo Covering Index:
CREATE INDEX idx_users_age_cover ON users(age) INCLUDE (name, email);
-- PostgreSQL chỉ cần đọc index, không cần mở bảng gốc.
```

## 5. Khi Nào KHÔNG Nên Tạo Index

- Bảng nhỏ (dưới vài nghìn dòng): Seq Scan nhanh hơn Index Scan.
- Cột có ít giá trị phân biệt (ví dụ: cột `gender` chỉ có M/F): Index không giúp thu hẹp kết quả.
- Bảng có tần suất INSERT/UPDATE/DELETE rất cao: Mỗi lần ghi, index cũng phải cập nhật theo, gây chậm ghi.
- Đã có quá nhiều index: Mỗi index tốn dung lượng đĩa và RAM (Shared Buffers phải cache cả index).
