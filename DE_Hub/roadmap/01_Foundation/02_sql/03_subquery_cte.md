## 3. Subquery & CTE

### 3.1 Subquery

```sql
-- Subquery trong WHERE
SELECT * FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);

-- Subquery trong FROM (derived table)
SELECT dept, avg_sal
FROM (
    SELECT department AS dept, AVG(salary) AS avg_sal
    FROM employees
    GROUP BY department
) sub
WHERE avg_sal > 60000;

-- EXISTS
SELECT c.name
FROM customers c
WHERE EXISTS (
    SELECT 1 FROM orders o
    WHERE o.customer_id = c.id
    AND o.created_at >= '2024-01-01'
);
```

### 3.2 CTE (Common Table Expression)

```sql
-- CTE cơ bản — dễ đọc hơn subquery
WITH monthly_revenue AS (
    SELECT
        DATE_TRUNC('month', order_date) AS month,
        SUM(total_amount) AS revenue
    FROM orders
    WHERE status = 'completed'
    GROUP BY DATE_TRUNC('month', order_date)
),
revenue_growth AS (
    SELECT
        month,
        revenue,
        LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
        revenue - LAG(revenue) OVER (ORDER BY month) AS growth
    FROM monthly_revenue
)
SELECT
    month,
    revenue,
    prev_revenue,
    growth,
    ROUND(growth * 100.0 / prev_revenue, 2) AS growth_pct
FROM revenue_growth
ORDER BY month;

-- Recursive CTE — ví dụ: org hierarchy
WITH RECURSIVE org_tree AS (
    -- Base case: CEO
    SELECT id, name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL

    UNION ALL

    -- Recursive case
    SELECT e.id, e.name, e.manager_id, t.level + 1
    FROM employees e
    JOIN org_tree t ON e.manager_id = t.id
)
SELECT * FROM org_tree ORDER BY level, name;
```

**⚠️ Lưu ý:**
- **CTE giúp code SQL dễ đọc hơn** — ưu tiên dùng CTE thay vì nested subquery
- CTE có thể reference lẫn nhau
- Recursive CTE hữu ích cho hierarchical data

---
