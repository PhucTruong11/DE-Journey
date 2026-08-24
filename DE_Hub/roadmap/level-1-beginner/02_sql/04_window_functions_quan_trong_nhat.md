## 4. Window Functions — Quan trọng nhất

> Window Functions là **kỹ năng SQL được hỏi nhiều nhất** trong phỏng vấn DE.

### 4.1 Ranking Functions

```sql
SELECT
    name,
    department,
    salary,
    -- Số thứ tự liên tục (1, 2, 3, 4, 5)
    ROW_NUMBER() OVER (
        PARTITION BY department
        ORDER BY salary DESC
    ) AS row_num,
    -- Xếp hạng có skip (1, 2, 2, 4, 5)
    RANK() OVER (
        PARTITION BY department
        ORDER BY salary DESC
    ) AS rank,
    -- Xếp hạng không skip (1, 2, 2, 3, 4)
    DENSE_RANK() OVER (
        PARTITION BY department
        ORDER BY salary DESC
    ) AS dense_rank,
    -- Phân nhóm (chia thành N nhóm)
    NTILE(4) OVER (ORDER BY salary) AS quartile
FROM employees;

-- Ứng dụng: lấy top 3 lương cao nhất mỗi phòng ban
WITH ranked AS (
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY department
            ORDER BY salary DESC
        ) AS rn
    FROM employees
)
SELECT * FROM ranked WHERE rn <= 3;
```

### 4.2 Aggregate Window Functions

```sql
SELECT
    order_date,
    amount,
    -- Tổng tích lũy (running total)
    SUM(amount) OVER (ORDER BY order_date) AS running_total,
    -- Trung bình động 7 ngày
    AVG(amount) OVER (
        ORDER BY order_date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS moving_avg_7d,
    -- Tổng theo department
    SUM(amount) OVER (PARTITION BY department) AS dept_total,
    -- Phần trăm so với tổng
    ROUND(
        amount * 100.0 / SUM(amount) OVER (), 2
    ) AS pct_of_total
FROM daily_sales;
```

### 4.3 LAG, LEAD, FIRST_VALUE, LAST_VALUE

```sql
SELECT
    month,
    revenue,
    -- Giá trị tháng trước
    LAG(revenue, 1) OVER (ORDER BY month) AS prev_month,
    -- Giá trị tháng sau
    LEAD(revenue, 1) OVER (ORDER BY month) AS next_month,
    -- Thay đổi so với tháng trước
    revenue - LAG(revenue) OVER (ORDER BY month) AS month_change,
    -- % thay đổi
    ROUND(
        (revenue - LAG(revenue) OVER (ORDER BY month))
        * 100.0 / LAG(revenue) OVER (ORDER BY month), 2
    ) AS pct_change,
    -- Giá trị đầu tiên trong partition
    FIRST_VALUE(revenue) OVER (
        PARTITION BY year ORDER BY month
    ) AS first_month_revenue
FROM monthly_revenue;
```

### 4.4 Frame Clause

```sql
-- ROWS vs RANGE
SUM(amount) OVER (
    ORDER BY order_date
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
)
-- ROWS: đếm theo vị trí row (chính xác)
-- RANGE: đếm theo giá trị (có thể bao gồm duplicates)

-- Frame options:
-- UNBOUNDED PRECEDING  → từ đầu partition
-- N PRECEDING          → N rows trước
-- CURRENT ROW          → row hiện tại
-- N FOLLOWING          → N rows sau
-- UNBOUNDED FOLLOWING  → đến cuối partition
```

---
