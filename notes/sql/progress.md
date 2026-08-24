# 📝 Ghi Chú SQL — Theo Dõi Tiến Độ

## 🗓️ Cập nhật: 23/08/2026

---

## ✅ Đã Học

### 1. SELECT — Lấy dữ liệu
```sql
SELECT * FROM customers;                          -- lấy tất cả cột
SELECT company_name, country FROM customers;       -- chọn cột cụ thể
SELECT company_name AS "Tên", country FROM customers; -- đặt tên alias
```

### 2. WHERE — Lọc điều kiện
```sql
WHERE country = 'Germany'           -- bằng (chữ dùng dấu '')
WHERE unit_price > 20               -- số không cần dấu ''
WHERE unit_price BETWEEN 10 AND 30  -- trong khoảng
WHERE country IN ('Germany', 'France') -- trong danh sách
WHERE company_name LIKE 'A%'        -- bắt đầu bằng A
WHERE company_name LIKE '%an%'      -- chứa chữ "an"
WHERE region IS NULL                -- giá trị rỗng
WHERE AND / OR                      -- kết hợp điều kiện
```

### 3. ORDER BY — Sắp xếp
```sql
ORDER BY unit_price ASC   -- tăng dần (mặc định)
ORDER BY unit_price DESC  -- giảm dần
LIMIT 5                   -- giới hạn 5 dòng
```

### 4. GROUP BY — Nhóm & Thống kê
```sql
SELECT country, COUNT(*) AS so_luong
FROM customers
GROUP BY country
ORDER BY so_luong DESC;

-- Các hàm hay dùng với GROUP BY:
COUNT(*)   -- đếm số dòng
SUM(cot)   -- tổng
AVG(cot)   -- trung bình
MAX(cot)   -- lớn nhất
MIN(cot)   -- nhỏ nhất
```

### 5. HAVING — Lọc sau GROUP BY
```sql
-- WHERE lọc TRƯỚC GROUP BY
-- HAVING lọc SAU GROUP BY (dùng với hàm thống kê)
HAVING COUNT(*) > 5
HAVING AVG(unit_price) > 25
```

### 6. Thứ tự viết SQL
```
SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT
```

### 7. JOIN — Kết hợp nhiều bảng

**Cấu trúc bảng có quan hệ:**
```
customers          orders              products
──────────         ──────────          ──────────
customer_id ──→    customer_id         product_id
company_name       product_id    ←──   product_name
country            quantity            unit_price
                   order_date
```

```sql
-- INNER JOIN: chỉ lấy dòng CÓ KHỚP ở cả 2 bảng
SELECT
    c.company_name,   -- c = alias của bảng customers
    o.order_date,     -- o = alias của bảng orders
    o.quantity
FROM customers AS c
INNER JOIN orders AS o ON c.customer_id = o.customer_id;
--                        ↑ cột chung giữa 2 bảng

-- LEFT JOIN: lấy TẤT CẢ bên trái, bên phải không khớp → NULL
SELECT c.company_name, o.order_date
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id;
-- → Ra tất cả khách hàng, kể cả chưa có đơn (order_date = NULL)

-- Nối 3 bảng cùng lúc
SELECT
    c.company_name,
    p.product_name,
    o.quantity,
    (p.unit_price * o.quantity) AS thanh_tien
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products  p ON o.product_id  = p.product_id;
```

**Hình dung trực quan:**
```
INNER JOIN:  [ A ∩ B ]      → chỉ phần giao nhau
LEFT JOIN:   [ A + (A∩B) ]  → toàn bộ bảng trái
RIGHT JOIN:  [ B + (A∩B) ]  → toàn bộ bảng phải
FULL JOIN:   [ A ∪ B ]      → tất cả cả 2 bảng
```

---

## 🟡 Đang Học

- [ ] Subquery — câu query lồng nhau

---

## 🔴 Chưa Học

- [ ] Window Functions (ROW_NUMBER, RANK, LAG, LEAD)
- [ ] CTE (WITH ... AS)
- [ ] Index, Performance tuning

---

## 💡 Tips Hay

- Dùng `--` để viết comment trong SQL
- `DISTINCT` để loại bỏ giá trị trùng lặp: `SELECT DISTINCT country FROM customers`
- Chữ string phải có dấu nháy đơn `''`, số thì không cần
- `=` để so sánh bằng (không phải `==` như Python)

---

## 🎯 Bài Tập Đã Làm

```sql
-- 1. Đếm khách hàng theo quốc gia
SELECT country, COUNT(*) AS total
FROM customers
GROUP BY country
ORDER BY total DESC;

-- 2. Sản phẩm giá > 20, sắp xếp giảm dần
SELECT product_name, unit_price
FROM products
WHERE unit_price > 20
ORDER BY unit_price DESC;

-- 3. Sản phẩm gần hết hàng
SELECT product_name, units_in_stock
FROM products
WHERE units_in_stock < 10
ORDER BY units_in_stock ASC;

-- 4. Khách hàng đã đặt hàng (INNER JOIN)
SELECT c.company_name, c.country, COUNT(o.order_id) AS so_don
FROM customers c
INNER JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.company_name, c.country
ORDER BY so_don DESC;

-- 5. Khách hàng CHƯA đặt hàng (LEFT JOIN + NULL)
SELECT c.company_name, c.country
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
WHERE o.order_id IS NULL;

-- 6. Chi tiết đơn hàng: tên khách + tên SP + thành tiền
SELECT
    c.company_name,
    p.product_name,
    p.unit_price,
    o.quantity,
    (p.unit_price * o.quantity) AS thanh_tien
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products  p ON o.product_id  = p.product_id
ORDER BY thanh_tien DESC;
```
