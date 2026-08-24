## 1. Khái niệm cốt lõi

### 1.1 Các thành phần cơ bản

| Khái niệm | Mô tả | Ví dụ |
|---|---|---|
| **Database** | Tập hợp các bảng có liên quan | `ecommerce_db` |
| **Schema** | Namespace để tổ chức bảng | `public`, `staging`, `analytics` |
| **Table** | Bảng dữ liệu (rows × columns) | `customers`, `orders` |
| **Row/Record** | Một bản ghi | Thông tin 1 khách hàng |
| **Column/Field** | Một thuộc tính | `name`, `email`, `created_at` |
| **Primary Key (PK)** | Định danh duy nhất mỗi row | `id`, `customer_id` |
| **Foreign Key (FK)** | Tham chiếu PK của bảng khác | `orders.customer_id → customers.id` |
| **Index** | Cấu trúc tăng tốc truy vấn | Index trên `email` column |
| **View** | Virtual table từ query | `CREATE VIEW active_users AS ...` |
| **Constraint** | Ràng buộc dữ liệu | NOT NULL, UNIQUE, CHECK |

### 1.2 Data Types thường dùng (PostgreSQL)

| Category | Type | Mô tả | Ví dụ |
|---|---|---|---|
| **Số nguyên** | `INTEGER` / `INT` | Số nguyên 4 bytes | 42 |
| | `BIGINT` | Số nguyên 8 bytes | 9999999999 |
| | `SERIAL` | Auto-increment integer | PK tự tăng |
| **Số thực** | `DECIMAL(p,s)` | Chính xác (tiền tệ) | 99999.99 |
| | `FLOAT` / `DOUBLE` | Xấp xỉ (khoa học) | 3.14159 |
| **Text** | `VARCHAR(n)` | Chuỗi có giới hạn | Tên, email |
| | `TEXT` | Chuỗi không giới hạn | Mô tả dài |
| **Boolean** | `BOOLEAN` | True/False | is_active |
| **Ngày giờ** | `DATE` | Chỉ ngày | 2024-01-15 |
| | `TIMESTAMP` | Ngày + giờ | 2024-01-15 10:30:00 |
| | `TIMESTAMPTZ` | Timestamp + timezone | Khuyên dùng! |
| **JSON** | `JSON` / `JSONB` | Dữ liệu JSON | Semi-structured data |
| **UUID** | `UUID` | ID duy nhất globally | Distributed systems |

**⚠️ Lưu ý:**
- Dùng `DECIMAL` cho tiền tệ, **KHÔNG** dùng `FLOAT` (sai số làm tròn)
- Luôn dùng `TIMESTAMPTZ` thay vì `TIMESTAMP` (có timezone)
- `JSONB` nhanh hơn `JSON` cho query (binary format, có thể index)

---
