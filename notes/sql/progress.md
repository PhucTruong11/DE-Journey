# 📝 Ghi Chú SQL — Theo Dõi Tiến Độ

## 🗓️ Cập nhật: 26/08/2026

---

# 🟢 TIER 1 — CƠ BẢN (Truy vấn dữ liệu)

> Đọc, lọc, sắp xếp dữ liệu từ bảng có sẵn.

---

### 1. SELECT — Lấy dữ liệu ✅
```sql
SELECT * FROM customers;                          -- lấy tất cả cột
SELECT company_name, country FROM customers;       -- chọn cột cụ thể
SELECT company_name AS "Tên", country FROM customers; -- đặt tên alias
SELECT DISTINCT country FROM customers;            -- loại trùng lặp
```

### 2. WHERE — Lọc điều kiện ✅
```sql
WHERE country = 'Germany'           -- bằng (chữ dùng dấu '')
WHERE unit_price > 20               -- số không cần dấu ''
WHERE unit_price BETWEEN 10 AND 30  -- trong khoảng
WHERE country IN ('Germany', 'France') -- trong danh sách
WHERE company_name LIKE 'A%'        -- bắt đầu bằng A
WHERE company_name LIKE '%an%'      -- chứa chữ "an"
WHERE region IS NULL                -- giá trị rỗng
WHERE region IS NOT NULL            -- không rỗng
WHERE country = 'Germany' AND unit_price > 20  -- kết hợp AND
WHERE country = 'Germany' OR country = 'France' -- kết hợp OR
WHERE NOT country = 'Germany'       -- phủ định
```

### 3. ORDER BY & LIMIT — Sắp xếp & Giới hạn ✅
```sql
ORDER BY unit_price ASC   -- tăng dần (mặc định)
ORDER BY unit_price DESC  -- giảm dần
ORDER BY country ASC, unit_price DESC  -- sắp xếp nhiều cột
LIMIT 5                   -- giới hạn 5 dòng
LIMIT 5 OFFSET 10        -- bỏ 10 dòng đầu, lấy 5 dòng tiếp
```

### 4. Aggregate Functions — Hàm thống kê ✅
```sql
SELECT COUNT(*) FROM customers;           -- đếm số dòng
SELECT SUM(unit_price) FROM products;     -- tổng
SELECT AVG(unit_price) FROM products;     -- trung bình
SELECT MAX(unit_price) FROM products;     -- lớn nhất
SELECT MIN(unit_price) FROM products;     -- nhỏ nhất
SELECT COUNT(DISTINCT country) FROM customers; -- đếm giá trị duy nhất
```

### 5. GROUP BY — Nhóm & Thống kê ✅
```sql
SELECT country, COUNT(*) AS so_luong
FROM customers
GROUP BY country
ORDER BY so_luong DESC;
```

### 6. HAVING — Lọc sau GROUP BY ✅
```sql
-- WHERE lọc TRƯỚC GROUP BY  → lọc từng dòng
-- HAVING lọc SAU GROUP BY   → lọc từng nhóm
HAVING COUNT(*) > 5
HAVING AVG(unit_price) > 25
```

### 7. Thứ tự thực thi SQL ✅
```
Viết:   SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT
Chạy:   FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
         ↑ SQL chạy theo thứ tự này, KHÔNG phải theo thứ tự viết
```

---

# 🟡 TIER 2 — TRUNG CẤP (Kết hợp & Biến đổi dữ liệu)

> Nối bảng, truy vấn lồng nhau, thao tác CRUD, kiểu dữ liệu.

---

### 8. JOIN — Kết hợp nhiều bảng ✅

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
    c.company_name,
    o.order_date,
    o.quantity
FROM customers AS c
INNER JOIN orders AS o ON c.customer_id = o.customer_id;

-- LEFT JOIN: lấy TẤT CẢ bên trái, bên phải không khớp → NULL
SELECT c.company_name, o.order_date
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id;

-- Nối 3 bảng cùng lúc
SELECT
    c.company_name,
    p.product_name,
    o.quantity,
    (p.unit_price * o.quantity) AS thanh_tien
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products  p ON o.product_id  = p.product_id;

-- SELF JOIN: nối bảng với chính nó (ví dụ: tìm nhân viên & quản lý)
SELECT
    e.name AS nhan_vien,
    m.name AS quan_ly
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.employee_id;

-- CROSS JOIN: tích Descartes — mỗi dòng bảng A × mỗi dòng bảng B
SELECT p.product_name, c.category_name
FROM products p
CROSS JOIN categories c;
```

**Hình dung trực quan:**
```
INNER JOIN:  [ A ∩ B ]      → chỉ phần giao nhau
LEFT JOIN:   [ A + (A∩B) ]  → toàn bộ bảng trái
RIGHT JOIN:  [ B + (A∩B) ]  → toàn bộ bảng phải
FULL JOIN:   [ A ∪ B ]      → tất cả cả 2 bảng
CROSS JOIN:  [ A × B ]      → mọi tổ hợp
SELF JOIN:   [ A ⟷ A ]     → bảng nối với chính nó
```

### 9. Subquery — Câu query lồng nhau 🟡
```sql
-- Subquery trong WHERE: tìm sản phẩm giá cao hơn trung bình
SELECT product_name, unit_price
FROM products
WHERE unit_price > (SELECT AVG(unit_price) FROM products);

-- Subquery trong FROM (Derived Table): dùng kết quả như 1 bảng tạm
SELECT top_countries.country, top_countries.total
FROM (
    SELECT country, COUNT(*) AS total
    FROM customers
    GROUP BY country
    HAVING COUNT(*) > 5
) AS top_countries
ORDER BY top_countries.total DESC;

-- Subquery trong SELECT: tính giá trị cho từng dòng
SELECT
    product_name,
    unit_price,
    (SELECT AVG(unit_price) FROM products) AS avg_price,
    unit_price - (SELECT AVG(unit_price) FROM products) AS chenh_lech
FROM products;

-- EXISTS: kiểm tra subquery có trả về dòng nào không
SELECT c.company_name
FROM customers c
WHERE EXISTS (
    SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id
);
-- → Chỉ lấy khách hàng đã từng đặt hàng

-- NOT EXISTS: ngược lại EXISTS
SELECT c.company_name
FROM customers c
WHERE NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id
);
-- → Khách hàng CHƯA BAO GIỜ đặt hàng

-- Correlated Subquery: subquery tham chiếu bảng ngoài
SELECT p.product_name, p.unit_price, p.category_id
FROM products p
WHERE p.unit_price = (
    SELECT MAX(p2.unit_price)
    FROM products p2
    WHERE p2.category_id = p.category_id  -- ← tham chiếu p bên ngoài
);
-- → Sản phẩm đắt nhất TRONG TỪNG danh mục
```

### 10. INSERT / UPDATE / DELETE — Thao tác dữ liệu (DML) 🔴
```sql
-- INSERT: thêm dòng mới
INSERT INTO customers (company_name, country)
VALUES ('FPT Software', 'Vietnam');

-- INSERT nhiều dòng
INSERT INTO customers (company_name, country)
VALUES
    ('Viettel', 'Vietnam'),
    ('VNG', 'Vietnam'),
    ('Momo', 'Vietnam');

-- INSERT từ SELECT (copy dữ liệu giữa các bảng)
INSERT INTO customers_backup (company_name, country)
SELECT company_name, country
FROM customers
WHERE country = 'Vietnam';

-- UPDATE: sửa dữ liệu có điều kiện
UPDATE products
SET unit_price = unit_price * 1.1   -- tăng giá 10%
WHERE category_id = 1;

-- DELETE: xóa dòng có điều kiện
DELETE FROM orders
WHERE order_date < '2020-01-01';

-- ⚠️ LUÔN có WHERE khi UPDATE/DELETE, nếu không → xóa/sửa TOÀN BỘ bảng!
```

### 11. CREATE / ALTER / DROP — Quản lý cấu trúc bảng (DDL) 🔴
```sql
-- CREATE TABLE: tạo bảng mới
CREATE TABLE employees (
    employee_id   SERIAL PRIMARY KEY,     -- tự tăng, khóa chính
    first_name    VARCHAR(50) NOT NULL,    -- chuỗi tối đa 50 ký tự, bắt buộc
    last_name     VARCHAR(50) NOT NULL,
    email         VARCHAR(100) UNIQUE,     -- không được trùng
    salary        DECIMAL(10, 2),          -- số thập phân (10 chữ số, 2 sau dấu phẩy)
    hire_date     DATE DEFAULT CURRENT_DATE, -- mặc định = ngày hiện tại
    department_id INTEGER REFERENCES departments(department_id), -- khóa ngoại
    is_active     BOOLEAN DEFAULT TRUE
);

-- ALTER TABLE: thay đổi cấu trúc bảng đã có
ALTER TABLE employees ADD COLUMN phone VARCHAR(20);       -- thêm cột
ALTER TABLE employees DROP COLUMN phone;                  -- xóa cột
ALTER TABLE employees ALTER COLUMN salary SET NOT NULL;   -- đổi ràng buộc
ALTER TABLE employees RENAME COLUMN salary TO base_salary; -- đổi tên cột
ALTER TABLE employees RENAME TO staff;                    -- đổi tên bảng

-- DROP TABLE: xóa bảng (MẤT dữ liệu!)
DROP TABLE IF EXISTS temp_data;   -- IF EXISTS để tránh lỗi

-- TRUNCATE: xóa TẤT CẢ dòng, giữ cấu trúc bảng (nhanh hơn DELETE)
TRUNCATE TABLE temp_data;
```

**Các kiểu dữ liệu thông dụng (PostgreSQL):**
```
INTEGER / INT        → số nguyên
SERIAL               → số nguyên tự tăng
DECIMAL(p, s)        → số thập phân (p tổng chữ số, s sau dấu phẩy)
VARCHAR(n)           → chuỗi tối đa n ký tự
TEXT                 → chuỗi không giới hạn
BOOLEAN              → TRUE / FALSE
DATE                 → ngày (2026-08-26)
TIMESTAMP            → ngày + giờ (2026-08-26 14:30:00)
JSONB                → dữ liệu JSON (PostgreSQL đặc biệt)
```

### 12. Constraints — Ràng buộc dữ liệu 🔴
```sql
-- PRIMARY KEY: định danh duy nhất mỗi dòng
employee_id SERIAL PRIMARY KEY

-- FOREIGN KEY: liên kết tới bảng khác
department_id INTEGER REFERENCES departments(department_id)

-- UNIQUE: không cho phép trùng lặp
email VARCHAR(100) UNIQUE

-- NOT NULL: bắt buộc phải có giá trị
first_name VARCHAR(50) NOT NULL

-- CHECK: ràng buộc điều kiện tùy chỉnh
salary DECIMAL CHECK (salary > 0)
age INTEGER CHECK (age >= 18 AND age <= 65)

-- DEFAULT: giá trị mặc định nếu không truyền vào
is_active BOOLEAN DEFAULT TRUE
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
```

### 13. UNION / INTERSECT / EXCEPT — Phép toán tập hợp 🔴
```sql
-- UNION: gộp kết quả 2 query, loại trùng
SELECT city FROM customers
UNION
SELECT city FROM suppliers;
-- → Tất cả thành phố (không trùng)

-- UNION ALL: gộp kết quả, GIỮ trùng (nhanh hơn)
SELECT city FROM customers
UNION ALL
SELECT city FROM suppliers;

-- INTERSECT: chỉ lấy phần CHUNG
SELECT city FROM customers
INTERSECT
SELECT city FROM suppliers;
-- → Thành phố có CẢ khách hàng VÀ nhà cung cấp

-- EXCEPT: lấy phần CÓ ở query 1 nhưng KHÔNG có ở query 2
SELECT city FROM customers
EXCEPT
SELECT city FROM suppliers;
-- → Thành phố CHỈ có khách hàng, không có nhà cung cấp

-- ⚠️ Quy tắc: cả 2 query phải có CÙNG SỐ CỘT và kiểu dữ liệu tương thích
```

### 14. CASE — Điều kiện trong SQL (giống if/else) 🔴
```sql
-- CASE đơn giản: phân loại dựa trên giá trị
SELECT
    product_name,
    unit_price,
    CASE
        WHEN unit_price < 10  THEN 'Rẻ'
        WHEN unit_price < 50  THEN 'Trung bình'
        WHEN unit_price < 100 THEN 'Đắt'
        ELSE 'Rất đắt'
    END AS phan_loai_gia
FROM products;

-- CASE trong GROUP BY: nhóm theo điều kiện
SELECT
    CASE
        WHEN unit_price < 20  THEN 'Giá thấp'
        WHEN unit_price < 50  THEN 'Giá trung'
        ELSE 'Giá cao'
    END AS nhom_gia,
    COUNT(*) AS so_san_pham
FROM products
GROUP BY nhom_gia;

-- CASE trong UPDATE
UPDATE employees
SET bonus = CASE
    WHEN performance_score >= 90 THEN salary * 0.2
    WHEN performance_score >= 70 THEN salary * 0.1
    ELSE 0
END;
```

### 15. Hàm xử lý chuỗi, số, ngày 🔴

**Chuỗi (String Functions):**
```sql
SELECT UPPER('hello');              -- → 'HELLO'
SELECT LOWER('HELLO');              -- → 'hello'
SELECT LENGTH('Vietnam');           -- → 7
SELECT TRIM('  hello  ');           -- → 'hello' (bỏ khoảng trắng 2 đầu)
SELECT SUBSTRING('PostgreSQL', 1, 4); -- → 'Post' (cắt chuỗi)
SELECT CONCAT(first_name, ' ', last_name) AS full_name; -- nối chuỗi
SELECT REPLACE('2026-08-26', '-', '/'); -- → '2026/08/26'
SELECT LEFT('PostgreSQL', 4);      -- → 'Post'
SELECT RIGHT('PostgreSQL', 3);     -- → 'SQL'
```

**Số (Math Functions):**
```sql
SELECT ROUND(3.14159, 2);          -- → 3.14
SELECT CEIL(4.1);                  -- → 5 (làm tròn lên)
SELECT FLOOR(4.9);                 -- → 4 (làm tròn xuống)
SELECT ABS(-42);                   -- → 42
SELECT MOD(10, 3);                 -- → 1 (phần dư)
SELECT POWER(2, 10);               -- → 1024
```

**Ngày (Date Functions — PostgreSQL):**
```sql
SELECT CURRENT_DATE;               -- → 2026-08-26
SELECT CURRENT_TIMESTAMP;          -- → 2026-08-26 14:30:00+07
SELECT NOW();                      -- → tương tự CURRENT_TIMESTAMP

SELECT EXTRACT(YEAR FROM order_date) AS nam;   -- lấy năm
SELECT EXTRACT(MONTH FROM order_date) AS thang; -- lấy tháng
SELECT EXTRACT(DOW FROM order_date) AS thu;    -- 0=CN, 1=T2, ...6=T7

SELECT order_date + INTERVAL '30 days';        -- cộng 30 ngày
SELECT AGE(NOW(), hire_date);                  -- khoảng cách thời gian

-- Lọc theo tháng/năm
SELECT * FROM orders
WHERE EXTRACT(YEAR FROM order_date) = 2026
  AND EXTRACT(MONTH FROM order_date) = 8;
```

**Chuyển đổi kiểu (Type Casting):**
```sql
SELECT CAST('123' AS INTEGER);     -- chuỗi → số
SELECT CAST(unit_price AS INTEGER); -- decimal → số nguyên
SELECT '2026-08-26'::DATE;         -- chuỗi → ngày (cú pháp PostgreSQL)
SELECT unit_price::TEXT;           -- số → chuỗi (cú pháp PostgreSQL)
```

### 16. COALESCE / NULLIF — Xử lý NULL 🔴
```sql
-- COALESCE: trả về giá trị ĐẦU TIÊN không phải NULL
SELECT
    company_name,
    COALESCE(phone, email, 'Không có thông tin') AS lien_he
FROM customers;
-- → Nếu phone = NULL thì lấy email, email cũng NULL thì lấy text mặc định

-- NULLIF: trả về NULL nếu 2 giá trị BẰNG nhau (tránh chia cho 0)
SELECT
    total_revenue / NULLIF(total_orders, 0) AS avg_order_value
FROM summary;
-- → Nếu total_orders = 0 → NULLIF trả về NULL → kết quả NULL thay vì lỗi
```

---

# 🟠 TIER 3 — NÂNG CAO (Phân tích & Tối ưu)

> Window Functions, CTE, View, Index — những công cụ mạnh cho Data Engineer.

---

### 17. CTE — Common Table Expressions (WITH ... AS) 🔴
```sql
-- CTE cơ bản: tạo "bảng tạm" dễ đọc hơn subquery
WITH top_customers AS (
    SELECT
        c.customer_id,
        c.company_name,
        COUNT(o.order_id) AS total_orders
    FROM customers c
    INNER JOIN orders o ON c.customer_id = o.customer_id
    GROUP BY c.customer_id, c.company_name
    HAVING COUNT(o.order_id) > 10
)
SELECT * FROM top_customers
ORDER BY total_orders DESC;

-- Nhiều CTE liên tiếp (dùng dấu phẩy)
WITH
monthly_sales AS (
    SELECT
        EXTRACT(MONTH FROM order_date) AS thang,
        SUM(quantity * unit_price) AS doanh_thu
    FROM orders o
    JOIN products p ON o.product_id = p.product_id
    GROUP BY thang
),
avg_monthly AS (
    SELECT AVG(doanh_thu) AS avg_doanh_thu
    FROM monthly_sales
)
SELECT
    ms.thang,
    ms.doanh_thu,
    am.avg_doanh_thu,
    CASE WHEN ms.doanh_thu > am.avg_doanh_thu THEN '📈 Trên TB' ELSE '📉 Dưới TB' END AS danh_gia
FROM monthly_sales ms
CROSS JOIN avg_monthly am
ORDER BY ms.thang;

-- Recursive CTE: truy vấn đệ quy (ví dụ: cây phân cấp nhân viên)
WITH RECURSIVE org_chart AS (
    -- Base case: CEO (không có manager)
    SELECT employee_id, name, manager_id, 1 AS cap_bac
    FROM employees
    WHERE manager_id IS NULL

    UNION ALL

    -- Recursive case: nhân viên có manager
    SELECT e.employee_id, e.name, e.manager_id, oc.cap_bac + 1
    FROM employees e
    INNER JOIN org_chart oc ON e.manager_id = oc.employee_id
)
SELECT * FROM org_chart ORDER BY cap_bac, name;

-- ⚠️ CTE dễ đọc hơn subquery lồng nhau → ưu tiên dùng CTE trong Data Engineering!
```

### 18. Window Functions — Hàm cửa sổ 🔴
```sql
-- ✨ Window Function = tính toán trên một "cửa sổ" dòng,
--    KHÔNG thu gọn dòng như GROUP BY

-- ROW_NUMBER: đánh số thứ tự (1, 2, 3, ...) — không trùng
SELECT
    product_name,
    category_id,
    unit_price,
    ROW_NUMBER() OVER (
        PARTITION BY category_id    -- nhóm theo category
        ORDER BY unit_price DESC    -- sắp xếp giảm dần trong nhóm
    ) AS hang_trong_nhom
FROM products;
-- → Đánh số 1, 2, 3 cho sản phẩm đắt nhất trong TỪNG danh mục

-- RANK: đánh hạng — CÓ trùng, BỎ số (1, 2, 2, 4)
-- DENSE_RANK: đánh hạng — CÓ trùng, KHÔNG bỏ số (1, 2, 2, 3)
SELECT
    product_name,
    unit_price,
    RANK()       OVER (ORDER BY unit_price DESC) AS rank,
    DENSE_RANK() OVER (ORDER BY unit_price DESC) AS dense_rank
FROM products;

-- LAG / LEAD: lấy giá trị dòng TRƯỚC / SAU
SELECT
    order_date,
    quantity,
    LAG(quantity, 1)  OVER (ORDER BY order_date) AS don_truoc,
    LEAD(quantity, 1) OVER (ORDER BY order_date) AS don_sau,
    quantity - LAG(quantity, 1) OVER (ORDER BY order_date) AS chenh_lech
FROM orders;
-- → So sánh đơn hàng hiện tại với đơn trước đó

-- SUM / AVG dạng Window: tính lũy kế / trung bình di động
SELECT
    order_date,
    quantity,
    SUM(quantity) OVER (ORDER BY order_date) AS luy_ke,
    AVG(quantity) OVER (
        ORDER BY order_date
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ) AS avg_3_ngay
FROM orders;

-- NTILE: chia đều thành N nhóm
SELECT
    product_name,
    unit_price,
    NTILE(4) OVER (ORDER BY unit_price) AS quartile
FROM products;
-- → Chia sản phẩm thành 4 nhóm giá (Q1, Q2, Q3, Q4)

-- FIRST_VALUE / LAST_VALUE
SELECT
    product_name,
    category_id,
    unit_price,
    FIRST_VALUE(product_name) OVER (
        PARTITION BY category_id ORDER BY unit_price DESC
    ) AS san_pham_dat_nhat
FROM products;
```

**Cú pháp tổng quát Window Function:**
```
function_name() OVER (
    [PARTITION BY col1, col2]   -- chia nhóm (tùy chọn)
    [ORDER BY col3 ASC/DESC]    -- sắp xếp trong nhóm
    [ROWS/RANGE BETWEEN ... AND ...]  -- khung cửa sổ
)
```

**So sánh GROUP BY vs Window Function:**
```
GROUP BY:         5 dòng → 1 dòng (thu gọn)
Window Function:  5 dòng → 5 dòng (giữ nguyên, thêm cột tính toán)
```

### 19. VIEW — Bảng ảo 🔴
```sql
-- CREATE VIEW: lưu query phức tạp thành "bảng ảo"
CREATE VIEW v_order_summary AS
SELECT
    c.company_name,
    COUNT(o.order_id) AS total_orders,
    SUM(p.unit_price * o.quantity) AS total_revenue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN products p ON o.product_id = p.product_id
GROUP BY c.company_name;

-- Dùng view như bảng bình thường
SELECT * FROM v_order_summary
WHERE total_revenue > 10000
ORDER BY total_revenue DESC;

-- Sửa view
CREATE OR REPLACE VIEW v_order_summary AS
SELECT ... ; -- query mới

-- Xóa view
DROP VIEW IF EXISTS v_order_summary;

-- MATERIALIZED VIEW (PostgreSQL): lưu kết quả vật lý, truy vấn nhanh hơn
CREATE MATERIALIZED VIEW mv_monthly_sales AS
SELECT
    EXTRACT(MONTH FROM order_date) AS month,
    SUM(quantity * unit_price) AS revenue
FROM orders o
JOIN products p ON o.product_id = p.product_id
GROUP BY month;

-- Refresh dữ liệu (phải chạy thủ công)
REFRESH MATERIALIZED VIEW mv_monthly_sales;

-- ⚠️ VIEW = query chạy lại mỗi lần gọi (luôn mới, có thể chậm)
-- ⚠️ MATERIALIZED VIEW = lưu kết quả (nhanh, nhưng cần REFRESH)
```

### 20. INDEX — Tối ưu hiệu suất truy vấn 🔴
```sql
-- CREATE INDEX: tạo chỉ mục để truy vấn nhanh hơn
CREATE INDEX idx_customers_country ON customers(country);
-- → Tìm WHERE country = 'Vietnam' nhanh hơn nhiều

-- Index trên nhiều cột (Composite Index)
CREATE INDEX idx_orders_customer_date
ON orders(customer_id, order_date);

-- Unique Index: vừa index vừa ràng buộc unique
CREATE UNIQUE INDEX idx_email ON employees(email);

-- Xóa index
DROP INDEX IF EXISTS idx_customers_country;

-- EXPLAIN ANALYZE: xem cách PostgreSQL chạy query
EXPLAIN ANALYZE
SELECT * FROM customers WHERE country = 'Germany';
-- → Hiển thị: Seq Scan vs Index Scan, thời gian thực thi, số dòng
```

**Khi nào nên / không nên tạo Index:**
```
✅ NÊN:                              ❌ KHÔNG NÊN:
├─ Cột thường dùng trong WHERE       ├─ Bảng nhỏ (< vài nghìn dòng)
├─ Cột dùng trong JOIN ON            ├─ Cột ít giá trị unique (TRUE/FALSE)
├─ Cột dùng trong ORDER BY           ├─ Bảng INSERT/UPDATE liên tục
└─ Cột có nhiều giá trị khác nhau    └─ Query đã đủ nhanh
```

---

# 🔴 TIER 4 — CHUYÊN SÂU (Quản trị & Data Engineering)

> Transaction, quyền hạn, procedure, và các kỹ thuật nâng cao cho DE pipeline.

---

### 21. Transaction — Giao dịch (ACID) 🔴
```sql
-- Transaction = nhóm nhiều lệnh thành 1 đơn vị: hoặc tất cả thành công, hoặc rollback

BEGIN;  -- bắt đầu transaction

UPDATE accounts SET balance = balance - 1000000 WHERE id = 1;  -- trừ tiền A
UPDATE accounts SET balance = balance + 1000000 WHERE id = 2;  -- cộng tiền B

COMMIT;    -- xác nhận tất cả thay đổi
-- hoặc
ROLLBACK;  -- hủy tất cả thay đổi nếu có lỗi

-- SAVEPOINT: điểm lưu trong transaction
BEGIN;
UPDATE products SET unit_price = 100 WHERE product_id = 1;
SAVEPOINT sp1;
UPDATE products SET unit_price = 200 WHERE product_id = 2;
ROLLBACK TO sp1;  -- chỉ hủy lệnh sau SAVEPOINT, giữ lệnh trước
COMMIT;
```

**ACID Properties:**
```
A - Atomicity:    Tất cả hoặc không gì cả
C - Consistency:  Dữ liệu luôn hợp lệ trước & sau transaction
I - Isolation:    Transaction này không thấy dữ liệu chưa commit của transaction khác
D - Durability:   Sau COMMIT, dữ liệu không bị mất dù hệ thống crash
```

### 22. DCL — Quyền hạn (GRANT / REVOKE) 🔴
```sql
-- Tạo user
CREATE USER analyst WITH PASSWORD 'secure_pass';

-- Tạo role (nhóm quyền)
CREATE ROLE readonly_role;

-- GRANT: cấp quyền
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly_role;
GRANT readonly_role TO analyst;  -- gán role cho user
GRANT SELECT, INSERT ON customers TO analyst;  -- cấp quyền cụ thể

-- REVOKE: thu hồi quyền
REVOKE INSERT ON customers FROM analyst;
REVOKE ALL PRIVILEGES ON products FROM analyst;

-- ⚠️ Nguyên tắc Least Privilege: chỉ cấp quyền TỐI THIỂU cần thiết
```

### 23. Stored Procedures & Functions 🔴
```sql
-- FUNCTION: trả về giá trị, dùng trong SELECT
CREATE OR REPLACE FUNCTION calc_tax(price DECIMAL, tax_rate DECIMAL DEFAULT 0.1)
RETURNS DECIMAL AS $$
BEGIN
    RETURN price * (1 + tax_rate);
END;
$$ LANGUAGE plpgsql;

SELECT product_name, calc_tax(unit_price) AS gia_sau_thue FROM products;

-- PROCEDURE: thực hiện hành động, không trả về giá trị trong SELECT
CREATE OR REPLACE PROCEDURE deactivate_old_customers(cutoff_date DATE)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE customers
    SET is_active = FALSE
    WHERE last_order_date < cutoff_date;

    RAISE NOTICE 'Đã deactivate % khách hàng', (SELECT COUNT(*) FROM customers WHERE NOT is_active);
END;
$$;

CALL deactivate_old_customers('2025-01-01');

-- ⚠️ Function dùng trong SELECT, Procedure dùng với CALL
```

### 24. Trigger — Tự động chạy khi có sự kiện 🔴
```sql
-- Tạo function cho trigger
CREATE OR REPLACE FUNCTION log_price_change()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO price_history (product_id, old_price, new_price, changed_at)
    VALUES (OLD.product_id, OLD.unit_price, NEW.unit_price, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Gắn trigger vào bảng
CREATE TRIGGER trg_price_change
AFTER UPDATE OF unit_price ON products   -- khi UPDATE cột unit_price
FOR EACH ROW                             -- chạy cho TỪNG dòng bị update
WHEN (OLD.unit_price IS DISTINCT FROM NEW.unit_price)  -- chỉ khi giá thay đổi
EXECUTE FUNCTION log_price_change();

-- Xóa trigger
DROP TRIGGER IF EXISTS trg_price_change ON products;
```

### 25. Kỹ thuật Data Engineering 🔴
```sql
-- UPSERT (INSERT ... ON CONFLICT): insert hoặc update nếu trùng key
INSERT INTO products (product_id, product_name, unit_price)
VALUES (1, 'Widget', 25.00)
ON CONFLICT (product_id) DO UPDATE
SET unit_price = EXCLUDED.unit_price,
    updated_at = NOW();
-- → Nếu product_id = 1 đã tồn tại → UPDATE giá mới

-- TEMP TABLE: bảng tạm, tự xóa khi đóng session
CREATE TEMP TABLE tmp_import (
    raw_name TEXT,
    raw_price TEXT
);
-- → Hay dùng khi import/transform dữ liệu trong ETL pipeline

-- COPY (PostgreSQL): import/export CSV nhanh
COPY customers TO '/tmp/customers.csv' WITH CSV HEADER;
COPY customers FROM '/tmp/customers.csv' WITH CSV HEADER;

-- GENERATE_SERIES: tạo dữ liệu dạng chuỗi
SELECT generate_series('2026-01-01'::DATE, '2026-12-31'::DATE, '1 month') AS month;
-- → Tạo 12 dòng, mỗi dòng 1 tháng → hay dùng để tạo bảng thời gian (Date Dimension)

-- STRING_AGG: gộp nhiều giá trị thành 1 chuỗi
SELECT
    category_id,
    STRING_AGG(product_name, ', ' ORDER BY product_name) AS danh_sach_sp
FROM products
GROUP BY category_id;
-- → "Chai, Mì, Nước" — gộp tên sản phẩm theo danh mục

-- LATERAL JOIN: subquery tham chiếu bảng bên ngoài (mạnh hơn correlated subquery)
SELECT c.company_name, recent.*
FROM customers c
CROSS JOIN LATERAL (
    SELECT order_date, quantity
    FROM orders o
    WHERE o.customer_id = c.customer_id
    ORDER BY order_date DESC
    LIMIT 3
) AS recent;
-- → Lấy 3 đơn hàng GẦN NHẤT của từng khách hàng
```

---

# 📊 TỔNG QUAN TIẾN ĐỘ

| Tier | Nhóm | Trạng thái |
|------|-------|------------|
| 🟢 T1 | 1. SELECT | ✅ |
| 🟢 T1 | 2. WHERE | ✅ |
| 🟢 T1 | 3. ORDER BY & LIMIT | ✅ |
| 🟢 T1 | 4. Aggregate Functions | ✅ |
| 🟢 T1 | 5. GROUP BY | ✅ |
| 🟢 T1 | 6. HAVING | ✅ |
| 🟢 T1 | 7. Thứ tự thực thi SQL | ✅ |
| 🟡 T2 | 8. JOIN | ✅ |
| 🟡 T2 | 9. Subquery | 🟡 Đang học |
| 🟡 T2 | 10. INSERT / UPDATE / DELETE | 🔴 |
| 🟡 T2 | 11. CREATE / ALTER / DROP | 🔴 |
| 🟡 T2 | 12. Constraints | 🔴 |
| 🟡 T2 | 13. UNION / INTERSECT / EXCEPT | 🔴 |
| 🟡 T2 | 14. CASE | 🔴 |
| 🟡 T2 | 15. Hàm chuỗi, số, ngày | 🔴 |
| 🟡 T2 | 16. COALESCE / NULLIF | 🔴 |
| 🟠 T3 | 17. CTE (WITH ... AS) | 🔴 |
| 🟠 T3 | 18. Window Functions | 🔴 |
| 🟠 T3 | 19. VIEW | 🔴 |
| 🟠 T3 | 20. INDEX & Performance | 🔴 |
| 🔴 T4 | 21. Transaction (ACID) | 🔴 |
| 🔴 T4 | 22. DCL (GRANT / REVOKE) | 🔴 |
| 🔴 T4 | 23. Stored Procedures & Functions | 🔴 |
| 🔴 T4 | 24. Trigger | 🔴 |
| 🔴 T4 | 25. Kỹ thuật Data Engineering | 🔴 |

---

## 💡 Kinh nghiệm thực chiến & Mẹo (Từ quá trình học)

### 1. Kinh nghiệm chọn & xử lý JOIN
- **Khi nào dùng `INNER JOIN` vs `LEFT JOIN`?**
  - **`INNER JOIN`**: Dùng khi chỉ phân tích những đối tượng CHẮC CHẮN đã có dữ liệu ở cả 2 bên. *(Ví dụ: Tính điểm học lực của sinh viên ĐÃ THI, danh sách đơn hàng ĐÃ BÁN).*
  - **`LEFT JOIN`**: Dùng khi cần GIỮ LẠI toàn bộ danh sách gốc bất kể họ đã phát sinh hành động hay chưa. *(Ví dụ: Lấy danh sách toàn bộ khách hàng kể cả người CHƯA TỪNG mua hàng, ứng viên CHƯA phỏng vấn).*

- **Mẹo lọc dữ liệu thiếu (NULL) / Tìm đối tượng "chưa từng làm gì":**
  - Hãy dùng `LEFT JOIN` và chọn cột ID của bảng bên phải `IS NULL`. *(Ví dụ: `WHERE orders.id IS NULL` → Khách hàng chưa mua hàng bao giờ).*
  - **Bẫy:** Tránh đặt điều kiện `WHERE` trên bảng bên trái *(Ví dụ: `users.id IS NULL`)* vì cột gốc bên trái luôn luôn có giá trị trong trường hợp `LEFT JOIN`.

- **Xử lý giá trị rỗng khi JOIN:**
  - Nếu dùng `LEFT JOIN`, các hàm tính toán bên phải có thể trả về `NULL`.
  - **Mẹo:** Luôn dùng `COALESCE(SUM(...), 0)` hoặc `COALESCE(ROUND(...), 0)` để đưa giá trị `NULL` về `0` cho an toàn và dễ tính toán tiếp.

### 2. Các nhóm hàm SQL thông dụng & Dấu hiệu nhận biết
- **Window Functions (Hàm phân tích / xếp hạng):**
  - *Đặc điểm:* Luôn đi kèm với mệnh đề `OVER (PARTITION BY ... ORDER BY ...)`.
  - `ROW_NUMBER()`: Đánh số thứ tự liên tục 1, 2, 3... *(Ví dụ: xếp hàng ứng viên từ cao xuống thấp).*
  - `DENSE_RANK()`: Đánh thứ hạng, đồng hạng thì bằng số và **KHÔNG nhảy số** phía sau. *(Ví dụ: Xếp loại học lực sinh viên, điểm bằng nhau cùng hạng).*
  - `PERCENT_RANK()`: Tính vị trí phần trăm từ `0` đến `1` (hoặc `0%` đến `100%`).
  - `NTILE(n)`: Chia đều toàn bộ tập dữ liệu thành `n` nhóm bằng nhau. *(Ví dụ: `NTILE(4)` chia thành 4 nhóm quartile).*

- **Aggregate Functions (Hàm gom nhóm tổng hợp):**
  - *Đặc điểm:* Bắt buộc đi kèm với `GROUP BY` cho các cột nằm ngoài hàm tổng hợp trong `SELECT`.
  - Bao gồm: `COUNT()`, `SUM()`, `AVG()`, `MIN()`, `MAX()`.

- **Scalar Functions (Hàm biến đổi dữ liệu từng dòng):**
  - `ROUND(giá_trị, n)`: Làm tròn `n` chữ số thập phân.
  - `CASE WHEN ... THEN ... ELSE ... END`: Cấu trúc điều kiện rẽ nhánh. *(Ví dụ: phân loại điểm Excellent, Good, Fair).*
  - `COALESCE(val1, val2, ...)`: Lấy giá trị ĐẦU TIÊN khác `NULL`.

### 3. Mẹo & Bẫy cần lưu ý khi viết SQL
- **Mẹo nhớ thứ tự viết code:**
  - `SELECT` $\rightarrow$ `FROM` $\rightarrow$ `JOIN ... ON` $\rightarrow$ `WHERE` $\rightarrow$ `GROUP BY` $\rightarrow$ `HAVING` $\rightarrow$ `ORDER BY` $\rightarrow$ `LIMIT`.

- **Mẹo nhớ thứ tự SQL thực thi (Logic Engine bên dưới):**
  - `FROM / JOIN` $\rightarrow$ `WHERE` $\rightarrow$ `GROUP BY` $\rightarrow$ `HAVING` $\rightarrow$ `SELECT (Window Functions)` $\rightarrow$ `ORDER BY` $\rightarrow$ `LIMIT`.
  - *(Nhờ thứ tự này, bạn luôn nhớ rằng `WHERE` chạy TRƯỚC `GROUP BY`, còn `ORDER BY` và `LIMIT` thì chạy SAU CÙNG).*

- **Tránh lỗi phân biệt chữ hoa/thường & gõ sai:**
  - Luôn kiểm tra kỹ chính tả giá trị chuỗi *(Ví dụ: 'Electronics' có chữ r, không phải 'Electonics')*.
  - Mặc định lọc chuỗi trong SQL có phân biệt chữ hoa/thường (Case-Sensitive). Hãy dùng `LOWER(col) = 'giá_trị_thường'` nếu cần.

- **Lưu ý tiêu chuẩn đầu ra (Tips làm bài tập/Thực tế):**
  - Nếu bài toán yêu cầu: *"Bằng điểm thì xếp cùng hạng và KHÔNG bỏ trống hạng tiếp theo"*, hãy nghĩ ngay tới **`DENSE_RANK()`**.
  - Nếu yêu cầu tie-break (xử lý khi bằng điểm): **LUÔN thêm cột thứ 2 vào `ORDER BY`**. *(Ví dụ: `ORDER BY avg_score DESC, student_code ASC` — ưu tiên điểm, nếu bằng điểm thì ưu tiên mã sinh viên theo Alphabet).*
  - `DISTINCT` để loại bỏ giá trị trùng lặp.
  - Dùng `--` để viết comment trong SQL.
  - `EXPLAIN ANALYZE` là "bạn thân" khi cần tối ưu query chậm.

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
