# Aggregation — GROUP BY & HAVING

## Aggregate Functions — Hàm thống kê

Aggregate functions tính toán trên **tập hợp nhiều dòng** và trả về **1 giá trị duy nhất**.

```sql
SELECT
    COUNT(*) AS total_rows,          -- Đếm số dòng (kể cả NULL)
    COUNT(salary) AS has_salary,     -- Đếm dòng có salary (bỏ NULL)
    COUNT(DISTINCT department) AS num_dept,  -- Đếm giá trị unique
    SUM(salary) AS total_salary,     -- Tổng
    AVG(salary) AS avg_salary,       -- Trung bình
    MIN(salary) AS min_salary,       -- Nhỏ nhất
    MAX(salary) AS max_salary        -- Lớn nhất
FROM employees;
```

**Lưu ý quan trọng về NULL:**
```
COUNT(*)      → đếm TẤT CẢ dòng, kể cả dòng có NULL
COUNT(column) → chỉ đếm dòng có giá trị (bỏ qua NULL)
SUM / AVG     → bỏ qua NULL khi tính (không coi NULL = 0)
```

Ví dụ: bảng có 100 dòng, 10 dòng salary = NULL
```
COUNT(*)      = 100
COUNT(salary) = 90
AVG(salary)   = SUM(salary) / 90   (chia cho 90, KHÔNG phải 100)
```

---

## GROUP BY — Nhóm dữ liệu

GROUP BY chia dữ liệu thành các **nhóm** dựa trên giá trị cột, rồi áp dụng aggregate function lên từng nhóm.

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

### Quy tắc bắt buộc

```
Mọi cột trong SELECT mà KHÔNG nằm trong aggregate function
→ BẮT BUỘC phải có trong GROUP BY

-- SAI: first_name không có trong GROUP BY
SELECT department, first_name, COUNT(*)
FROM employees
GROUP BY department;

-- ĐÚNG: hoặc thêm first_name vào GROUP BY, hoặc bỏ nó khỏi SELECT
SELECT department, COUNT(*)
FROM employees
GROUP BY department;
```

### Thực tế doanh nghiệp

**a) Báo cáo doanh thu theo tháng:**
```sql
SELECT
    EXTRACT(YEAR FROM order_date)  AS nam,
    EXTRACT(MONTH FROM order_date) AS thang,
    COUNT(order_id)                AS so_don,
    SUM(quantity * unit_price)     AS doanh_thu,
    AVG(quantity * unit_price)     AS trung_binh_don
FROM orders o
JOIN products p ON o.product_id = p.product_id
WHERE order_date >= '2025-01-01'
GROUP BY nam, thang
ORDER BY nam, thang;
```

**b) Top 10 khách hàng theo doanh thu:**
```sql
SELECT
    c.company_name,
    COUNT(o.order_id)              AS tong_don,
    SUM(o.quantity * p.unit_price) AS tong_chi_tieu,
    MIN(o.order_date)              AS don_dau_tien,
    MAX(o.order_date)              AS don_gan_nhat
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
JOIN products p ON o.product_id = p.product_id
GROUP BY c.company_name
ORDER BY tong_chi_tieu DESC
LIMIT 10;
```

**c) Data Quality — đếm dữ liệu NULL theo cột:**
```sql
SELECT
    COUNT(*) AS total,
    COUNT(email)   AS co_email,
    COUNT(*) - COUNT(email) AS thieu_email,
    COUNT(phone)   AS co_phone,
    COUNT(*) - COUNT(phone) AS thieu_phone
FROM customers;
-- Nhanh chóng biết bao nhiêu % dữ liệu bị thiếu
```

---

## HAVING — Lọc sau khi GROUP BY

HAVING lọc **từng nhóm** (sau GROUP BY), khác với WHERE lọc **từng dòng** (trước GROUP BY).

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

### WHERE vs HAVING — So sánh

```
┌──────────────┬─────────────────────────┬──────────────────────────┐
│              │ WHERE                   │ HAVING                   │
├──────────────┼─────────────────────────┼──────────────────────────┤
│ Thời điểm    │ TRƯỚC GROUP BY          │ SAU GROUP BY             │
│ Lọc cái gì?  │ Từng dòng               │ Từng nhóm                │
│ Dùng agg?    │ KHÔNG dùng được         │ Dùng được (COUNT, SUM)   │
│ Ví dụ        │ WHERE salary > 50000    │ HAVING COUNT(*) > 5      │
└──────────────┴─────────────────────────┴──────────────────────────┘
```

### Kết hợp WHERE + HAVING

```sql
SELECT
    department,
    COUNT(*) AS num_employees,
    ROUND(AVG(salary), 2) AS avg_salary
FROM employees
WHERE hire_date >= '2023-01-01'       -- Buoc 1: lọc chỉ NV mới
GROUP BY department                    -- Buoc 2: nhóm theo phòng ban
HAVING COUNT(*) >= 3                   -- Buoc 3: chỉ phòng >= 3 người
ORDER BY avg_salary DESC               -- Buoc 4: sắp xếp
LIMIT 5;                               -- Buoc 5: lấy top 5
```

---

## Thứ tự thực thi SQL

```
Viết:   SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT
Chạy:   FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
          1       2        3          4        5         6         7
```

Tại sao quan trọng?
- Alias đặt ở SELECT (bước 5) nên **không dùng được** trong WHERE (bước 2) hay HAVING (bước 4) trên một số RDBMS
- WHERE chạy trước GROUP BY → lọc càng nhiều ở WHERE → query càng nhanh

---

## Patterns hay dùng trong thực tế

**a) Tìm giá trị trùng lặp (duplicates):**
```sql
SELECT email, COUNT(*) AS so_lan
FROM customers
GROUP BY email
HAVING COUNT(*) > 1;
-- Tim tat ca email bị trùng
```

**b) Phân loại + đếm (dùng CASE trong GROUP BY):**
```sql
SELECT
    CASE
        WHEN salary < 30000  THEN 'Junior'
        WHEN salary < 70000  THEN 'Mid'
        WHEN salary < 100000 THEN 'Senior'
        ELSE 'Lead'
    END AS cap_bac,
    COUNT(*) AS so_nhan_vien,
    AVG(salary) AS luong_trung_binh
FROM employees
GROUP BY cap_bac
ORDER BY luong_trung_binh;
```

**c) Phần trăm đóng góp của từng nhóm:**
```sql
SELECT
    department,
    SUM(salary) AS tong_luong,
    ROUND(
        SUM(salary) * 100.0 / (SELECT SUM(salary) FROM employees), 2
    ) AS phan_tram
FROM employees
GROUP BY department
ORDER BY phan_tram DESC;
-- Engineering: 45%, Sales: 30%, HR: 15%, ...
```

**d) Thống kê theo khoảng thời gian (time series):**
```sql
SELECT
    DATE_TRUNC('week', order_date) AS tuan,
    COUNT(*)                       AS so_don,
    SUM(quantity * unit_price)     AS doanh_thu
FROM orders o
JOIN products p ON o.product_id = p.product_id
GROUP BY tuan
ORDER BY tuan;
-- Doanh thu theo từng tuần → vẽ biểu đồ trend
```

---

## Tips

- `WHERE` khong dung duoc aggregate function → dùng `HAVING`
- `GROUP BY` bắt buộc khi SELECT có cả cột thường + aggregate function
- `COUNT(*)` đếm tất cả dòng, `COUNT(column)` bỏ qua NULL
- Luôn dùng `ROUND()` khi hiển thị AVG → tránh số thập phân dài vô nghĩa
- Lọc ở WHERE trước khi GROUP BY giúp query nhanh hơn đáng kể
- Dùng alias cho aggregate (`AS total`) → dễ đọc và dùng ở ORDER BY
