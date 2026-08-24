## 1. Cơ bản — SQL Fundamentals

### 1.1 SELECT & Filtering

```sql
-- Lấy tất cả columns
SELECT * FROM employees;

-- Lấy columns cụ thể
SELECT first_name, last_name, salary
FROM employees;

-- Alias
SELECT
    first_name AS ten,
    salary * 12 AS luong_nam
FROM employees;

-- DISTINCT — loại bỏ trùng lặp
SELECT DISTINCT department FROM employees;

-- WHERE — lọc dữ liệu
SELECT * FROM orders
WHERE status = 'completed'
  AND total_amount > 1000
  AND created_at >= '2024-01-01';

-- IN, BETWEEN, LIKE
SELECT * FROM products
WHERE category IN ('Electronics', 'Books')
  AND price BETWEEN 10 AND 500
  AND name LIKE '%Pro%';    -- chứa "Pro"

-- IS NULL / IS NOT NULL
SELECT * FROM customers
WHERE email IS NOT NULL
  AND phone IS NULL;
```

### 1.2 ORDER BY & LIMIT

```sql
-- Sắp xếp
SELECT * FROM employees
ORDER BY salary DESC, first_name ASC;

-- Top N
SELECT * FROM products
ORDER BY sales_count DESC
LIMIT 10;

-- Phân trang (PostgreSQL)
SELECT * FROM orders
ORDER BY created_at DESC
LIMIT 20 OFFSET 40;  -- Page 3, mỗi page 20 records
```

### 1.3 Aggregation — GROUP BY

```sql
-- Các hàm aggregate
SELECT
    department,
    COUNT(*) AS employee_count,
    AVG(salary) AS avg_salary,
    SUM(salary) AS total_salary,
    MIN(salary) AS min_salary,
    MAX(salary) AS max_salary
FROM employees
GROUP BY department;

-- HAVING — filter sau aggregation
SELECT
    department,
    COUNT(*) AS cnt,
    AVG(salary) AS avg_sal
FROM employees
GROUP BY department
HAVING COUNT(*) >= 5 AND AVG(salary) > 50000;

-- GROUPING SETS, ROLLUP, CUBE (nâng cao)
SELECT
    COALESCE(department, 'TOTAL') AS department,
    COALESCE(position, 'ALL') AS position,
    COUNT(*) AS cnt
FROM employees
GROUP BY ROLLUP(department, position);
```

**⚠️ Thứ tự thực thi SQL:**
```
FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT
```
> Hiểu thứ tự này giúp debug query hiệu quả hơn.

---
