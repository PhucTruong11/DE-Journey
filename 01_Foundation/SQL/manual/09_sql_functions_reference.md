# SQL Functions Reference - Bản Đồ Tổng Quan

> Toàn bộ hàm trong SQL chia thành 3 nhóm chính.
> Hiểu rõ nhóm nào để biết khi nào dùng, viết ở đâu, kết quả trả về gì.

---

## Thứ tự thực thi của SQL (Logic chạy step-by-step)

Khi bạn viết 1 câu query, SQL **KHÔNG** chạy theo thứ tự bạn viết.
Nó chạy theo thứ tự logic như sau:

```
Bước   Mệnh đề              Làm gì?                         Ví dụ
-----  --------------------  ----------------------------   ---------------------------
 1     FROM / JOIN           Xác định bảng nào, nối bảng    FROM customers c LEFT JOIN orders o
 2     WHERE                 Lọc TỪNG DÒNG (trước nhóm)     WHERE o.order_date >= '2025-01-01'
 3     GROUP BY              Nhóm các dòng lại             GROUP BY c.customer_id
 4     Aggregate Functions   Tính COUNT, SUM, AVG...        COUNT(o.id), SUM(o.amount)
 5     HAVING                Lọc TỪNG NHÓM (sau nhóm)       HAVING COUNT(o.id) > 5
 6     Window Functions      Tính trên "cửa sổ" dòng        ROW_NUMBER() OVER(...)
 7     SELECT                Chọn cột, đặt alias            SELECT c.name, total
 8     DISTINCT              Loại bỏ dòng trùng             SELECT DISTINCT ...
 9     ORDER BY              Sắp xếp kết quả               ORDER BY total DESC
10     LIMIT / OFFSET        Giới hạn số dòng               LIMIT 10
```

### Tại sao quan trọng?

```
- WHERE chạy ở bước 2 → KHÔNG dùng được alias đặt ở SELECT (bước 7)
- HAVING chạy ở bước 5 → dùng được aggregate vì aggregate chạy ở bước 4
- Window Function chạy ở bước 6 → SAU GROUP BY
  → nên có thể dùng kết quả aggregate (SUM, COUNT) bên trong OVER()
- ORDER BY chạy ở bước 9 → dùng được alias vì SELECT đã chạy xong
```

**Ví dụ minh họa theo từng bước:**
```sql
-- Query:
SELECT
    c.full_name,
    COUNT(o.id) AS order_count,
    COALESCE(SUM(o.total_amount), 0) AS total_spending,
    ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(o.total_amount), 0) DESC) AS rank
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
GROUP BY c.id, c.full_name
ORDER BY rank;

-- SQL chạy như thế này:
-- Bước 1: FROM   → lấy bảng customers
-- Bước 1: JOIN   → nối với orders (LEFT JOIN giữ tất cả customers)
-- Bước 2: WHERE  → không có → bỏ qua
-- Bước 3: GROUP BY → nhóm theo c.id, c.full_name
-- Bước 4: Aggregate → tính COUNT(o.id), SUM(o.total_amount) cho từng nhóm
-- Bước 5: HAVING → không có → bỏ qua
-- Bước 6: Window → ROW_NUMBER() dựa trên SUM đã tính ở bước 4
-- Bước 7: SELECT → chọn các cột, đặt alias
-- Bước 9: ORDER BY → sắp xếp theo rank
```

---

## Nhóm 1: Aggregate Functions (Hàm tổng hợp)

> Nhận **nhiều dòng** làm đầu vào → trả về **1 giá trị**.
> Thường đi với `GROUP BY`. Nếu không có GROUP BY → tính trên TOÀN BỘ bảng.

### Danh sách đầy đủ

| Hàm | Chức năng | Ví dụ |
|-----|-----------|-------|
| `COUNT(*)` | Đếm tất cả dòng (kể cả NULL) | `COUNT(*)` → 100 |
| `COUNT(col)` | Đếm dòng có giá trị (bỏ NULL) | `COUNT(email)` → 90 |
| `COUNT(DISTINCT col)` | Đếm giá trị unique | `COUNT(DISTINCT country)` → 15 |
| `SUM(col)` | Tổng | `SUM(salary)` → 5000000 |
| `AVG(col)` | Trung bình (bỏ qua NULL) | `AVG(salary)` → 55000 |
| `MIN(col)` | Giá trị nhỏ nhất | `MIN(hire_date)` → '2020-01-15' |
| `MAX(col)` | Giá trị lớn nhất | `MAX(salary)` → 120000 |
| `STRING_AGG(col, sep)` | Gộp nhiều giá trị thành 1 chuỗi | `STRING_AGG(name, ', ')` → 'A, B, C' |
| `ARRAY_AGG(col)` | Gộp thành mảng (PostgreSQL) | `ARRAY_AGG(tag)` → {sql, python} |
| `BOOL_AND(col)` | TRUE nếu TẤT CẢ là TRUE | `BOOL_AND(is_active)` |
| `BOOL_OR(col)` | TRUE nếu CÓ ÍT NHẤT 1 TRUE | `BOOL_OR(is_active)` |

### Lưu ý

```
- Aggregate KHÔNG dùng được trong WHERE (dùng HAVING)
- COUNT(*) đếm cả NULL, COUNT(col) bỏ qua NULL
- AVG = SUM / COUNT(col), KHÔNG phải SUM / COUNT(*)
- Tất cả aggregate (trừ COUNT(*)) đều bỏ qua NULL
```

---

## Nhóm 2: Window Functions (Hàm cửa sổ)

> Tính toán trên một "cửa sổ" dòng liên quan,
> **KHÔNG gộp dòng** như GROUP BY → giữ nguyên số dòng.
> Luôn đi với mệnh đề `OVER(...)`.

### 2a. Ranking Functions (Xếp hạng)

| Hàm | Chức năng | Giá trị trùng | Ví dụ kết quả |
|-----|-----------|---------------|---------------|
| `ROW_NUMBER()` | Số thứ tự, KHÔNG trùng | Luôn unique | 1, 2, 3, 4 |
| `RANK()` | Xếp hạng, CÓ trùng, BỎ số | Có gap | 1, 1, 3, 4 |
| `DENSE_RANK()` | Xếp hạng, CÓ trùng, KHÔNG bỏ số | Liên tục | 1, 1, 2, 3 |
| `NTILE(n)` | Chia đều thành n nhóm | — | 1, 1, 2, 2, 3, 3 |
| `PERCENT_RANK()` | Vị trí tương đối (0.0 → 1.0) | — | 0.0, 0.0, 0.67, 1.0 |
| `CUME_DIST()` | Tỉ lệ dòng <= giá trị hiện tại | — | 0.5, 0.5, 0.75, 1.0 |

```sql
-- So sánh tất cả ranking functions
SELECT
    product_name,
    unit_price,
    ROW_NUMBER()  OVER (ORDER BY unit_price DESC) AS row_num,
    RANK()        OVER (ORDER BY unit_price DESC) AS rank,
    DENSE_RANK()  OVER (ORDER BY unit_price DESC) AS dense_rank,
    NTILE(4)      OVER (ORDER BY unit_price DESC) AS quartile,
    PERCENT_RANK() OVER (ORDER BY unit_price DESC) AS pct_rank,
    CUME_DIST()   OVER (ORDER BY unit_price DESC) AS cume_dist
FROM products;
```

**PERCENT_RANK giải thích:**
```
Công thức: (rank - 1) / (tong_so_dong - 1)

Ví dụ: 10 sản phẩm, sản phẩm hạng 1 (đắt nhất):
  PERCENT_RANK = (1 - 1) / (10 - 1) = 0.0    → top 0% (cao nhất)

Sản phẩm hạng 5:
  PERCENT_RANK = (5 - 1) / (10 - 1) = 0.44   → top 44%

Sản phẩm hạng 10 (rẻ nhất):
  PERCENT_RANK = (10 - 1) / (10 - 1) = 1.0   → top 100% (thấp nhất)

→ Hay dùng để phân loại: top 10% khách hàng, bottom 20% sản phẩm...
```

### 2b. Navigation Functions (Di chuyển giữa các dòng)

| Hàm | Chức năng | Ví dụ |
|-----|-----------|-------|
| `LAG(col, n)` | Lấy giá trị dòng TRƯỚC n bước | So sánh tháng này vs tháng trước |
| `LEAD(col, n)` | Lấy giá trị dòng SAU n bước | Dự đoán xu hướng |
| `FIRST_VALUE(col)` | Giá trị DÒNG ĐẦU trong window | Tìm sản phẩm đắt nhất trong nhóm |
| `LAST_VALUE(col)` | Giá trị DÒNG CUỐI trong window | Tìm sản phẩm rẻ nhất trong nhóm |
| `NTH_VALUE(col, n)` | Giá trị dòng thứ N | Lấy sản phẩm hạng 2 |

```sql
-- LAG / LEAD: so sánh với dòng trước/sau
SELECT
    order_date,
    revenue,
    LAG(revenue, 1) OVER (ORDER BY order_date) AS thang_truoc,
    revenue - LAG(revenue, 1) OVER (ORDER BY order_date) AS tang_truong
FROM monthly_sales;
```

### 2c. Aggregate dạng Window (Có OVER)

> Cũng là COUNT, SUM, AVG nhưng thêm `OVER(...)` → không gộp dòng.

```sql
SELECT
    order_date,
    amount,
    -- Tổng tích lũy (running total)
    SUM(amount) OVER (ORDER BY order_date) AS running_total,
    -- Trung bình 3 dòng gần nhất (moving average)
    AVG(amount) OVER (
        ORDER BY order_date
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
    ) AS moving_avg_3,
    -- Phần trăm dòng hiện tại / tổng
    amount * 100.0 / SUM(amount) OVER () AS pct_of_total
FROM orders;
```

### 2d. Window Frame (Khung cửa sổ)

```
ROWS BETWEEN ... AND ...

Các option:
  UNBOUNDED PRECEDING   → từ dòng đầu tiên
  n PRECEDING           → n dòng trước
  CURRENT ROW           → dòng hiện tại
  n FOLLOWING            → n dòng sau
  UNBOUNDED FOLLOWING    → đến dòng cuối cùng

Ví dụ:
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW  → tổng tích lũy
  ROWS BETWEEN 2 PRECEDING AND CURRENT ROW          → trung bình 3 dòng
  ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING           → trung bình 3 dòng (giữa)
```

---

## Nhóm 3: Scalar Functions (Hàm xử lý từng dòng)

> Nhận **1 giá trị** làm đầu vào → trả về **1 giá trị**.
> Chạy độc lập trên TỪNG dòng, không cần GROUP BY hay OVER.

### 3a. String Functions (Chuỗi)

| Hàm | Chức năng | Ví dụ | Kết quả |
|-----|-----------|-------|---------|
| `UPPER(s)` | Chuyển hoa | `UPPER('hello')` | `'HELLO'` |
| `LOWER(s)` | Chuyển thường | `LOWER('HELLO')` | `'hello'` |
| `LENGTH(s)` | Độ dài chuỗi | `LENGTH('Vietnam')` | `7` |
| `TRIM(s)` | Bỏ khoảng trắng 2 đầu | `TRIM('  hi  ')` | `'hi'` |
| `LTRIM(s)` / `RTRIM(s)` | Bỏ trắng trái/phải | `LTRIM('  hi')` | `'hi'` |
| `LEFT(s, n)` | Lấy n ký tự đầu | `LEFT('PostgreSQL', 4)` | `'Post'` |
| `RIGHT(s, n)` | Lấy n ký tự cuối | `RIGHT('PostgreSQL', 3)` | `'SQL'` |
| `SUBSTRING(s, pos, len)` | Cắt chuỗi | `SUBSTRING('PostgreSQL', 1, 4)` | `'Post'` |
| `REPLACE(s, old, new)` | Thay thế | `REPLACE('2026-08-30', '-', '/')` | `'2026/08/30'` |
| `CONCAT(a, b, ...)` | Nối chuỗi | `CONCAT('Hello', ' ', 'World')` | `'Hello World'` |
| `SPLIT_PART(s, sep, n)` | Tách chuỗi lấy phần n | `SPLIT_PART('a-b-c', '-', 2)` | `'b'` |
| `POSITION(sub IN s)` | Vị trí xuất hiện | `POSITION('SQL' IN 'PostgreSQL')` | `8` |
| `REPEAT(s, n)` | Lặp lại n lần | `REPEAT('ab', 3)` | `'ababab'` |
| `REVERSE(s)` | Đảo ngược | `REVERSE('hello')` | `'olleh'` |
| `INITCAP(s)` | Viết hoa chữ đầu | `INITCAP('hello world')` | `'Hello World'` |

### 3b. Math Functions (Số)

| Hàm | Chức năng | Ví dụ | Kết quả |
|-----|-----------|-------|---------|
| `ROUND(n, d)` | Làm tròn d chữ số | `ROUND(3.14159, 2)` | `3.14` |
| `CEIL(n)` / `CEILING(n)` | Làm tròn LÊN | `CEIL(4.1)` | `5` |
| `FLOOR(n)` | Làm tròn XUỐNG | `FLOOR(4.9)` | `4` |
| `ABS(n)` | Giá trị tuyệt đối | `ABS(-42)` | `42` |
| `MOD(a, b)` | Phần dư | `MOD(10, 3)` | `1` |
| `POWER(a, b)` | Lũy thừa | `POWER(2, 10)` | `1024` |
| `SQRT(n)` | Căn bậc 2 | `SQRT(144)` | `12` |
| `SIGN(n)` | Dấu (-1, 0, 1) | `SIGN(-5)` | `-1` |
| `TRUNC(n, d)` | Cắt số (không làm tròn) | `TRUNC(3.789, 2)` | `3.78` |
| `RANDOM()` | Số ngẫu nhiên 0.0-1.0 | `RANDOM()` | `0.7234...` |
| `GREATEST(a, b, ...)` | Lớn nhất trong ds | `GREATEST(1, 5, 3)` | `5` |
| `LEAST(a, b, ...)` | Nhỏ nhất trong ds | `LEAST(1, 5, 3)` | `1` |

**ROUND giải thích:**
```sql
-- ROUND(gia_tri, so_chu_so_thap_phan)
SELECT ROUND(3.14159, 2);    -- → 3.14
SELECT ROUND(3.14159, 0);    -- → 3
SELECT ROUND(3.14159);       -- → 3 (mặc định 0 chữ số)
SELECT ROUND(1234.5, -2);    -- → 1200 (làm tròn hàng trăm)

-- Hay dùng với AVG để tránh số thập phân dài vô nghĩa
SELECT ROUND(AVG(salary), 2) AS avg_salary FROM employees;
-- → 55000.00 thay vì 55000.123456789
```

### 3c. Date/Time Functions (Ngày giờ — PostgreSQL)

| Hàm | Chức năng | Ví dụ | Kết quả |
|-----|-----------|-------|---------|
| `CURRENT_DATE` | Ngày hôm nay | `CURRENT_DATE` | `2026-08-30` |
| `CURRENT_TIMESTAMP` / `NOW()` | Ngày giờ hiện tại | `NOW()` | `2026-08-30 15:00:00+07` |
| `EXTRACT(part FROM date)` | Lấy thành phần | `EXTRACT(MONTH FROM '2026-08-30')` | `8` |
| `DATE_TRUNC(part, date)` | Cắt về đầu kỳ | `DATE_TRUNC('month', '2026-08-30')` | `2026-08-01` |
| `AGE(a, b)` | Khoảng cách | `AGE('2026-08-30', '2020-01-01')` | `6 years 7 mons 29 days` |
| `date + INTERVAL` | Cộng ngày | `'2026-08-30'::DATE + INTERVAL '30 days'` | `2026-09-29` |
| `DATE_PART(part, date)` | Giống EXTRACT | `DATE_PART('year', NOW())` | `2026` |
| `TO_CHAR(date, fmt)` | Format ngày → chuỗi | `TO_CHAR(NOW(), 'DD/MM/YYYY')` | `30/08/2026` |
| `TO_DATE(s, fmt)` | Chuỗi → ngày | `TO_DATE('30/08/2026', 'DD/MM/YYYY')` | `2026-08-30` |

```
EXTRACT các part hay dùng:
  YEAR, MONTH, DAY, HOUR, MINUTE, SECOND
  DOW (0=CN, 1=T2...6=T7), DOY (ngày trong năm 1-366)
  WEEK (tuần trong năm), QUARTER (quý 1-4)
```

### 3d. Conditional Functions (Điều kiện)

| Hàm | Chức năng | Ví dụ |
|-----|-----------|-------|
| `COALESCE(a, b, ...)` | Giá trị đầu tiên KHÔNG NULL | `COALESCE(phone, email, 'N/A')` |
| `NULLIF(a, b)` | Trả NULL nếu a = b | `x / NULLIF(y, 0)` (tránh chia cho 0) |
| `CASE WHEN ... END` | if/else trong SQL | Xem bên dưới |
| `GREATEST(a, b)` | Lớn nhất | `GREATEST(price, min_price)` |
| `LEAST(a, b)` | Nhỏ nhất | `LEAST(price, max_price)` |

```sql
-- CASE WHEN đầy đủ
SELECT
    product_name,
    unit_price,
    CASE
        WHEN unit_price < 10  THEN 'Rẻ'
        WHEN unit_price < 50  THEN 'Trung bình'
        WHEN unit_price < 100 THEN 'Đắt'
        ELSE 'Rất đắt'
    END AS phan_loai
FROM products;
```

### 3e. Type Casting (Chuyển đổi kiểu)

```sql
-- Cú pháp chuẩn SQL
CAST('123' AS INTEGER)           -- chuỗi → số
CAST(unit_price AS INTEGER)      -- decimal → số nguyên
CAST('2026-08-30' AS DATE)       -- chuỗi → ngày

-- Cú pháp PostgreSQL (ngắn hơn)
'123'::INTEGER
unit_price::TEXT
'2026-08-30'::DATE
```

---

## So sánh 3 nhóm hàm

```
┌──────────────────┬────────────────────────┬──────────────────────────┬──────────────────────────┐
│                  │ Aggregate              │ Window                   │ Scalar                   │
├──────────────────┼────────────────────────┼──────────────────────────┼──────────────────────────┤
│ Đầu vào          │ Nhiều dòng             │ Nhiều dòng (cửa sổ)      │ 1 dòng                   │
│ Đầu ra           │ 1 giá trị / nhóm       │ 1 giá trị / dòng         │ 1 giá trị / dòng         │
│ Gộp dòng?        │ CÓ (giảm số dòng)      │ KHÔNG (giữ nguyên)       │ KHÔNG                    │
│ Cần GROUP BY?    │ Thường có              │ KHÔNG                    │ KHÔNG                    │
│ Cần OVER()?      │ KHÔNG                  │ CÓ (bắt buộc)            │ KHÔNG                    │
│ Ví dụ            │ COUNT(*), SUM(col)     │ ROW_NUMBER() OVER(...)   │ UPPER('hi'), ROUND(3.14) │
│ Chạy ở bước      │ 4 (sau GROUP BY)       │ 6 (sau HAVING)           │ 7 (trong SELECT)         │
└──────────────────┴────────────────────────┴──────────────────────────┴──────────────────────────┘
```

**Lưu ý:** SUM, COUNT, AVG có thể là Aggregate HOẶC Window tùy vào cách dùng:
```sql
-- Aggregate (có GROUP BY, gộp dòng)
SELECT department, SUM(salary) FROM employees GROUP BY department;

-- Window (có OVER, không gộp dòng)
SELECT name, salary, SUM(salary) OVER (ORDER BY name) AS running FROM employees;
```

---

## Pattern nâng cao: GROUP BY + Window Function

Đây là pattern khá thường gặp trong thực tế và phỏng vấn.
Window Function chạy SAU GROUP BY (bước 6 vs bước 3),
nên có thể dùng kết quả aggregate bên trong OVER().

```sql
-- Bài toán: xếp hạng khách hàng theo tổng chi tiêu
SELECT
    c.full_name,
    COUNT(o.id) AS order_count,
    COALESCE(SUM(o.total_amount), 0) AS total_spending,
    COALESCE(AVG(o.total_amount), 0) AS avg_order_value,
    ROW_NUMBER() OVER (
        ORDER BY COALESCE(SUM(o.total_amount), 0) DESC,
                 c.full_name ASC
    ) AS spending_rank
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
GROUP BY c.id, c.full_name
ORDER BY spending_rank;

-- Giải thích:
-- 1. LEFT JOIN: giữ tất cả khách (kể cả chưa mua)
-- 2. GROUP BY: nhóm theo khách hàng
-- 3. COUNT, SUM, AVG: tính aggregate cho mỗi nhóm
-- 4. ROW_NUMBER() OVER: xếp hạng dựa trên SUM đã tính
--    → Dùng được vì Window chạy SAU GROUP BY
-- 5. COALESCE: khách chưa mua → SUM = NULL → thay bằng 0
```

```sql
-- Bài toán: doanh thu theo tháng + tăng trưởng so với tháng trước
SELECT
    EXTRACT(MONTH FROM order_date) AS thang,
    SUM(amount) AS doanh_thu,
    RANK() OVER (ORDER BY SUM(amount) DESC) AS rank_doanh_thu,
    SUM(amount) - LAG(SUM(amount)) OVER (ORDER BY EXTRACT(MONTH FROM order_date))
        AS tang_truong_so_voi_thang_truoc
FROM orders
GROUP BY thang
ORDER BY thang;
```

---

## Mẹo hay

**Naming convention:**
```
- Aggregate result  → đặt tên mô tả: total_spending, avg_salary, order_count
- Window ranking    → dùng _rank: spending_rank, salary_rank
- Phần trăm         → dùng _pct: revenue_pct, pct_of_total
```

**Performance:**
```
- ROUND() chỉ dùng khi hiển thị, không dùng khi tính trung gian
- Window Functions chậm hơn Aggregate → chỉ dùng khi cần
- Nhiều OVER() giống nhau? Dùng WINDOW clause để gom lại:

  SELECT
      name, salary,
      ROW_NUMBER() OVER w AS rn,
      RANK()       OVER w AS rnk,
      DENSE_RANK() OVER w AS drnk
  FROM employees
  WINDOW w AS (ORDER BY salary DESC);  -- định nghĩa 1 lần, dùng nhiều lần
```

**Cách chọn hàm ranking:**
```
Cần duy nhất, không trùng?       → ROW_NUMBER
Cần trùng, bỏ số (1,1,3)?        → RANK
Cần trùng, liên tục (1,1,2)?     → DENSE_RANK
Cần chia nhóm đều (Q1,Q2...)?    → NTILE
Cần tỉ lệ % (top 10%, 20%)?      → PERCENT_RANK hoặc CUME_DIST
```
