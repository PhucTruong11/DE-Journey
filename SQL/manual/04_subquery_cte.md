# 📖 Subquery & CTE

## Subquery — Query lồng trong query

### Subquery trong WHERE

```sql
-- NV có lương cao hơn trung bình
SELECT * FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);

-- NV ở department có > 10 người
SELECT * FROM employees
WHERE department_id IN (
    SELECT department_id FROM employees
    GROUP BY department_id
    HAVING COUNT(*) > 10
);
```

### Subquery trong FROM (Derived Table)

```sql
SELECT dept_stats.department, dept_stats.avg_salary
FROM (
    SELECT department, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY department
) AS dept_stats
WHERE dept_stats.avg_salary > 50000;
```

### EXISTS / NOT EXISTS

```sql
-- Department có ít nhất 1 nhân viên
SELECT * FROM departments d
WHERE EXISTS (
    SELECT 1 FROM employees e WHERE e.department_id = d.id
);
```

---

## CTE — Common Table Expression (WITH)

> CTE giống subquery nhưng **dễ đọc hơn nhiều**, đặt tên rõ ràng.

### CTE cơ bản

```sql
WITH dept_salary AS (
    SELECT department, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY department
)
SELECT * FROM dept_salary
WHERE avg_salary > 60000;
```

### Nhiều CTE

```sql
WITH
high_earners AS (
    SELECT * FROM employees WHERE salary > 80000
),
dept_count AS (
    SELECT department, COUNT(*) AS cnt
    FROM high_earners
    GROUP BY department
)
SELECT * FROM dept_count ORDER BY cnt DESC;
```

### Recursive CTE (nâng cao)

```sql
-- Tìm cây phân cấp manager
WITH RECURSIVE org_chart AS (
    -- Base case: CEO (không có manager)
    SELECT id, first_name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL

    UNION ALL

    -- Recursive: nhân viên → manager
    SELECT e.id, e.first_name, e.manager_id, oc.level + 1
    FROM employees e
    JOIN org_chart oc ON e.manager_id = oc.id
)
SELECT * FROM org_chart ORDER BY level;
```

---

## 💡 CTE vs Subquery — Khi nào dùng cái nào?

| Tiêu chí | Subquery | CTE |
|----------|----------|-----|
| Đọc hiểu | Khó đọc khi lồng sâu | Rõ ràng, có tên |
| Tái sử dụng | Không (phải viết lại) | Có (dùng lại trong cùng query) |
| Recursive | Không hỗ trợ | Hỗ trợ |
| Performance | Tương đương | Tương đương (optimizer xử lý giống nhau) |

> 🎯 **Quy tắc**: Ưu tiên dùng **CTE** — dễ đọc, dễ debug, dễ maintain.
