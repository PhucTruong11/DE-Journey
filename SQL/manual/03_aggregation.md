# 📖 Aggregation — GROUP BY & HAVING

## Aggregate Functions

```sql
SELECT
    COUNT(*) AS total_rows,          -- Đếm số dòng
    COUNT(DISTINCT department) AS num_dept,  -- Đếm giá trị unique
    SUM(salary) AS total_salary,     -- Tổng
    AVG(salary) AS avg_salary,       -- Trung bình
    MIN(salary) AS min_salary,       -- Nhỏ nhất
    MAX(salary) AS max_salary        -- Lớn nhất
FROM employees;
```

## GROUP BY — Nhóm dữ liệu

```sql
-- Thống kê theo department
SELECT
    department,
    COUNT(*) AS num_employees,
    AVG(salary) AS avg_salary,
    MAX(salary) AS max_salary
FROM employees
GROUP BY department;

-- Nhóm theo nhiều cột
SELECT department, job_title, COUNT(*) AS count
FROM employees
GROUP BY department, job_title;
```

## HAVING — Lọc sau khi GROUP BY

```sql
-- Chỉ lấy department có > 5 nhân viên
SELECT department, COUNT(*) AS num_employees
FROM employees
GROUP BY department
HAVING COUNT(*) > 5;

-- Department có lương trung bình > 60000
SELECT department, AVG(salary) AS avg_salary
FROM employees
GROUP BY department
HAVING AVG(salary) > 60000;
```

## Thứ tự thực thi SQL

```
FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
  1       2        3          4        5         6         7
```

> ⚠️ `WHERE` lọc **trước** GROUP BY (lọc từng dòng)
> ⚠️ `HAVING` lọc **sau** GROUP BY (lọc từng nhóm)

## Ví dụ kết hợp

```sql
SELECT
    department,
    COUNT(*) AS num_employees,
    ROUND(AVG(salary), 2) AS avg_salary
FROM employees
WHERE hire_date >= '2023-01-01'       -- Lọc trước: chỉ NV mới
GROUP BY department
HAVING COUNT(*) >= 3                   -- Lọc sau: >= 3 người
ORDER BY avg_salary DESC
LIMIT 5;
```

---

## 💡 Tips

- `WHERE` không dùng được aggregate function → dùng `HAVING`
- `GROUP BY` bắt buộc khi SELECT có cả cột thường + aggregate function
- `COUNT(*)` đếm tất cả dòng, `COUNT(column)` bỏ qua NULL
