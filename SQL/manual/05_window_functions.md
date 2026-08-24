# 📖 Window Functions — Phân Tích Nâng Cao

> Window Functions cho phép tính toán trên một "cửa sổ" các dòng liên quan mà **không gộp dòng** như GROUP BY.

## Cú pháp chung

```sql
function_name() OVER (
    PARTITION BY column     -- Chia nhóm (tùy chọn)
    ORDER BY column         -- Sắp xếp trong nhóm
    ROWS/RANGE ...          -- Frame (tùy chọn)
)
```

---

## ROW_NUMBER, RANK, DENSE_RANK

```sql
SELECT
    first_name,
    department,
    salary,
    ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num,
    RANK()       OVER (ORDER BY salary DESC) AS rank,
    DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rank
FROM employees;
```

**Khác nhau khi có giá trị bằng nhau:**

| Salary | ROW_NUMBER | RANK | DENSE_RANK |
|--------|-----------|------|------------|
| 100k   | 1         | 1    | 1          |
| 100k   | 2         | 1    | 1          |
| 90k    | 3         | 3    | 2          |
| 80k    | 4         | 4    | 3          |

## PARTITION BY — Chia nhóm

```sql
-- Xếp hạng lương TRONG MỖI department
SELECT
    first_name, department, salary,
    RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dept_rank
FROM employees;
```

## LAG & LEAD — Lấy dòng trước/sau

```sql
SELECT
    month,
    revenue,
    LAG(revenue, 1)  OVER (ORDER BY month) AS prev_month,  -- Tháng trước
    LEAD(revenue, 1) OVER (ORDER BY month) AS next_month,  -- Tháng sau
    revenue - LAG(revenue, 1) OVER (ORDER BY month) AS growth  -- Tăng trưởng
FROM monthly_sales;
```

## SUM / AVG / COUNT OVER — Running Aggregation

```sql
SELECT
    order_date,
    amount,
    SUM(amount) OVER (ORDER BY order_date) AS running_total,  -- Tổng tích lũy
    AVG(amount) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
        AS moving_avg_3  -- Trung bình 3 dòng gần nhất
FROM orders;
```

## FIRST_VALUE & LAST_VALUE

```sql
SELECT
    first_name, department, salary,
    FIRST_VALUE(first_name) OVER (
        PARTITION BY department ORDER BY salary DESC
    ) AS highest_paid_in_dept
FROM employees;
```

## NTILE — Chia thành N nhóm bằng nhau

```sql
-- Chia nhân viên thành 4 nhóm theo lương
SELECT
    first_name, salary,
    NTILE(4) OVER (ORDER BY salary DESC) AS quartile
FROM employees;
```

---

## 💡 Tips

- Window Function **không gộp dòng** (khác GROUP BY)
- Dùng `PARTITION BY` như `GROUP BY` nhưng giữ nguyên số dòng
- `ROW_NUMBER()` luôn unique, `RANK()` có thể trùng
- Window Functions chạy **sau** WHERE/GROUP BY/HAVING
- Rất hay dùng trong phỏng vấn DE!
