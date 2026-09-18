# Vòng Đời Của Một Câu Query

> Khi bạn gõ `SELECT * FROM users WHERE age > 25;` và bấm Enter, PostgreSQL KHÔNG đọc thẳng từ đĩa và trả kết quả. Nó đi qua 5 giai đoạn xử lý rất tinh vi.

## 5 Giai Đoạn Xử Lý Query

```
SQL Text ──→ [1. Parser] ──→ [2. Analyzer] ──→ [3. Rewriter] ──→ [4. Planner/Optimizer] ──→ [5. Executor] ──→ Kết quả
```

### Giai đoạn 1: Parser (Phân tích cú pháp)

Biến câu SQL dạng text thành một **Parse Tree** (cây cú pháp). Nếu bạn viết sai cú pháp (ví dụ: thiếu dấu `;`, viết sai `SELCT`), lỗi sẽ phát sinh ở bước này.

```
SELECT name FROM users WHERE age > 25
              ↓
         [Parse Tree]
         ├── Type: SELECT
         ├── Target: name
         ├── From: users
         └── Where: age > 25
```

### Giai đoạn 2: Analyzer (Phân tích ngữ nghĩa)

Kiểm tra xem các đối tượng trong câu SQL có thực sự tồn tại không.
- Bảng `users` có tồn tại trong database không?
- Cột `name` và `age` có thuộc bảng `users` không?
- User hiện tại có quyền SELECT trên bảng đó không?

Nếu sai, lỗi trả về dạng: `ERROR: relation "users" does not exist`.

### Giai đoạn 3: Rewriter (Viết lại query)

Biến đổi query dựa trên các Rules và Views. Nếu bạn SELECT từ một VIEW, PostgreSQL sẽ thay thế VIEW bằng câu query gốc bên dưới nó ở bước này.

```sql
-- Bạn viết:
SELECT * FROM v_active_users;

-- PostgreSQL viết lại thành:
SELECT * FROM users WHERE is_active = TRUE;
```

### Giai đoạn 4: Planner / Optimizer (Lập kế hoạch thực thi)

Đây là giai đoạn QUAN TRỌNG NHẤT và phức tạp nhất. PostgreSQL sẽ tìm ra cách nhanh nhất để lấy dữ liệu bạn yêu cầu. Nó dựa vào:
- **Thống kê** (Statistics): Bảng này có bao nhiêu dòng? Cột `age` có bao nhiêu giá trị khác nhau? Phân bố dữ liệu ra sao?
- **Index**: Bảng có index trên cột `age` không?
- **Chi phí (Cost)**: Tính toán chi phí cho từng phương án (đọc tuần tự vs dùng index) và chọn phương án rẻ nhất.

```
Phương án A: Seq Scan (Duyệt toàn bộ bảng)     → Cost = 1000
Phương án B: Index Scan (Dùng Index trên cột age) → Cost = 50
                                                      ↑
                                              PostgreSQL chọn phương án B
```

### Giai đoạn 5: Executor (Thực thi)

Thực hiện kế hoạch đã chọn ở bước 4. Đọc dữ liệu từ Shared Buffers (hoặc đĩa nếu chưa có trong cache), lọc theo điều kiện, sắp xếp, và trả kết quả về cho client.

## Tại Sao Data Engineer Cần Biết Điều Này?

1. **Query chậm?** Bạn sẽ biết phải nhìn vào bước 4 (Planner) bằng lệnh `EXPLAIN ANALYZE` để xem PostgreSQL đang chọn kế hoạch nào, và liệu nó có đang chọn sai không (ví dụ: Seq Scan thay vì Index Scan).
2. **Statistics lỗi thời?** Nếu thống kê không cập nhật, Planner sẽ ước tính sai số dòng và chọn kế hoạch tồi. Giải pháp: chạy `ANALYZE table_name;` để cập nhật thống kê.
3. **View chồng View?** Rewriter sẽ mở tất cả ra, dẫn đến query phình to. Cần cẩn thận khi dùng nested views.
