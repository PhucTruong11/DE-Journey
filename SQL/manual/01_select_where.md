# 📖 SELECT & WHERE — Truy Vấn Cơ Bản

## SELECT — Lấy Dữ Liệu

```sql
-- Lấy tất cả cột
SELECT * FROM employees;

-- Lấy cột cụ thể
SELECT first_name, last_name, salary FROM employees;

-- Đặt alias
SELECT first_name AS ten, salary AS luong FROM employees;

-- Loại bỏ trùng lặp
SELECT DISTINCT department FROM employees;
```

## WHERE — Lọc Dữ Liệu

```sql
-- So sánh
SELECT * FROM employees WHERE salary > 50000;
SELECT * FROM employees WHERE department = 'Engineering';

-- AND, OR, NOT
SELECT * FROM employees WHERE salary > 50000 AND department = 'Sales';
SELECT * FROM employees WHERE department = 'Sales' OR department = 'Marketing';
SELECT * FROM employees WHERE NOT department = 'HR';

-- BETWEEN
SELECT * FROM employees WHERE salary BETWEEN 40000 AND 80000;

-- IN
SELECT * FROM employees WHERE department IN ('Sales', 'Marketing', 'HR');

-- LIKE (pattern matching)
SELECT * FROM employees WHERE first_name LIKE 'T%';    -- Bắt đầu bằng T
SELECT * FROM employees WHERE last_name LIKE '%son';    -- Kết thúc bằng son
SELECT * FROM employees WHERE email LIKE '%@gmail.com'; -- Email Gmail

-- IS NULL / IS NOT NULL
SELECT * FROM employees WHERE manager_id IS NULL;
```

## ORDER BY — Sắp Xếp

```sql
SELECT * FROM employees ORDER BY salary DESC;          -- Giảm dần
SELECT * FROM employees ORDER BY department, salary;   -- Nhiều cột
```

## LIMIT & OFFSET

```sql
SELECT * FROM employees ORDER BY salary DESC LIMIT 10;           -- Top 10
SELECT * FROM employees ORDER BY salary DESC LIMIT 10 OFFSET 20; -- Trang 3
```

---

## 💡 Tips

- `SELECT *` chỉ dùng khi explore data, production nên chỉ lấy cột cần thiết
- `LIKE` với `%` ở đầu (VD: `'%son'`) không dùng được index → chậm
- `IS NULL` khác `= NULL` — luôn dùng `IS NULL`
