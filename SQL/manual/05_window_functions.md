# Window Functions — Phân Tích Nâng Cao

> Window Functions cho phép tính toán trên một "cửa sổ" các dòng liên quan
> mà **không gộp dòng** như GROUP BY → giữ nguyên số dòng.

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

## PERCENT_RANK và CUME_DIST

```sql
SELECT
    product_name,
    unit_price,
    PERCENT_RANK() OVER (ORDER BY unit_price DESC) AS pct_rank,
    CUME_DIST()    OVER (ORDER BY unit_price DESC) AS cume_dist
FROM products;
```

**Giải thích:**
```
PERCENT_RANK = (rank - 1) / (tong_dong - 1)
  → Giá trị từ 0.0 (cao nhất) đến 1.0 (thấp nhất)
  → Dòng đầu tiên luôn = 0.0, dòng cuối luôn = 1.0

CUME_DIST = so_dong_nho_hon_hoac_bang / tong_dong
  → Tỉ lệ dòng có giá trị <= dòng hiện tại
  → Luôn > 0, dòng cuối luôn = 1.0

Ví dụ 10 sản phẩm:
  Hạng 1:  PERCENT_RANK = 0.0    CUME_DIST = 0.1
  Hạng 3:  PERCENT_RANK = 0.22   CUME_DIST = 0.3
  Hạng 10: PERCENT_RANK = 1.0    CUME_DIST = 1.0
```

**Use case: lọc top N%**
```sql
-- Tìm top 20% sản phẩm rẻ nhất
SELECT * FROM (
    SELECT
        product_name,
        unit_price,
        PERCENT_RANK() OVER (ORDER BY unit_price ASC) AS pct
    FROM products
) sub
WHERE pct <= 0.20;
```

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

## GROUP BY + Window Function (Pattern nâng cao)

Window Function chạy **SAU** GROUP BY trong thứ tự thực thi,
nên có thể dùng kết quả aggregate (SUM, COUNT) bên trong OVER().

```sql
-- Xếp hạng khách hàng theo tổng chi tiêu
SELECT
    c.full_name,
    COUNT(o.id) AS order_count,
    COALESCE(SUM(o.total_amount), 0) AS total_spending,
    ROW_NUMBER() OVER (
        ORDER BY COALESCE(SUM(o.total_amount), 0) DESC,
                 c.full_name ASC
    ) AS spending_rank
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
GROUP BY c.id, c.full_name
ORDER BY spending_rank;

-- Doanh thu theo tháng + tăng trưởng so với tháng trước
SELECT
    EXTRACT(MONTH FROM order_date) AS thang,
    SUM(amount) AS doanh_thu,
    SUM(amount) - LAG(SUM(amount)) OVER (ORDER BY EXTRACT(MONTH FROM order_date))
        AS tang_truong
FROM orders
GROUP BY thang
ORDER BY thang;
```

---

## WINDOW clause — Gom nhiều OVER giống nhau

Khi nhiều cột dùng cùng OVER(...), dùng WINDOW clause để định nghĩa 1 lần:

```sql
-- Thay vì lặp lại OVER(...) 3 lần:
SELECT
    name, salary,
    ROW_NUMBER() OVER w AS rn,
    RANK()       OVER w AS rnk,
    DENSE_RANK() OVER w AS drnk
FROM employees
WINDOW w AS (ORDER BY salary DESC);
```

---

## Tips

- Window Function **không gộp dòng** (khác GROUP BY)
- Dùng `PARTITION BY` như `GROUP BY` nhưng giữ nguyên số dòng
- `ROW_NUMBER()` luôn unique, `RANK()` có thể trùng
- Window Functions chạy **sau** WHERE/GROUP BY/HAVING (bước 6)
- Dùng được aggregate (SUM, COUNT) bên trong OVER() khi có GROUP BY
- Rất hay dùng trong phỏng vấn DE!

**Cách chọn hàm ranking:**
```
Cần duy nhất, không trùng?       → ROW_NUMBER
Cần trùng, bỏ số (1,1,3)?        → RANK
Cần trùng, liên tục (1,1,2)?     → DENSE_RANK
Cần chia nhóm đều (Q1,Q2...)?    → NTILE
Cần tỉ lệ % (top 10%)?           → PERCENT_RANK / CUME_DIST
```
