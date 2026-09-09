# JOINs — Kết Hợp Nhiều Bảng

## Các Loại JOIN — Hình Dung Trực Quan

```
         LEFT JOIN              INNER JOIN             RIGHT JOIN
      ┌─────┬─────┐          ┌─────┬─────┐          ┌─────┬─────┐
      │█████│░░░░░│          │░░░░░│░░░░░│          │░░░░░│█████│
      │█ A █│█████│          │░ A ░│█████│          │█████│█ B █│
      │█████│░░░░░│          │░░░░░│█████│          │░░░░░│█████│
      └─────┴─────┘          └─────┴─────┘          └─────┴─────┘
       Tất cả A +             Chỉ phần               Tất cả B +
       khớp B                 khớp nhau               khớp A

                          FULL OUTER JOIN
                        ┌─────┬─────┐
                        │█████│█████│
                        │█ A █│█ B █│
                        │█████│█████│
                        └─────┴─────┘
                         Tất cả A + B
```

---

## 1. INNER JOIN — Chỉ lấy dòng khớp nhau

### Bản chất
- Trả về **chỉ** những dòng có giá trị khớp ở **cả hai** bảng.
- Nếu dòng bên A không có bạn ở bên B → **bị loại bỏ** (và ngược lại).
- Là JOIN **an toàn nhất** vì kết quả không bao giờ có NULL do JOIN tạo ra.

### Cú pháp
```sql
SELECT e.first_name, d.department_name
FROM employees e
INNER JOIN departments d ON e.department_id = d.id;
-- "JOIN" viết không có INNER cũng được → mặc định là INNER JOIN
```

### Thực tế doanh nghiệp

**a) Báo cáo doanh thu — Chỉ đơn hàng HỢP LỆ:**
```sql
-- Báo cáo chỉ cần đơn hàng có đầy đủ thông tin khách + sản phẩm
SELECT
    c.company_name    AS khach_hang,
    p.product_name    AS san_pham,
    o.quantity,
    (p.unit_price * o.quantity) AS thanh_tien,
    o.order_date
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products  p ON o.product_id  = p.product_id
WHERE o.order_date >= '2026-01-01';
-- → Đơn hàng nào thiếu customer_id hoặc product_id → tự động bị loại
```

**b) Thống kê nhân viên theo phòng ban:**
```sql
-- Chỉ đếm nhân viên THỰC SỰ thuộc phòng ban (bỏ qua nhân viên chưa gán phòng)
SELECT
    d.department_name,
    COUNT(e.id) AS so_nhan_vien,
    AVG(e.salary) AS luong_trung_binh
FROM departments d
INNER JOIN employees e ON d.id = e.department_id
GROUP BY d.department_name
ORDER BY so_nhan_vien DESC;
```

### Lưu ý
```
┌─────────────────────────────────────────────────────────────────────┐
│ INNER JOIN có thể GIẢM số dòng so với bảng gốc!                     │
│                                                                     │
│ Nếu bạn JOIN bảng orders (1000 dòng) với customers (500 dòng)       │
│ mà có 50 orders không có customer_id hợp lệ                         │
│ → kết quả chỉ còn 950 dòng                                          │
│                                                                     │
│ → Đây là "data loss ẩn" — nếu không biết thì nghĩ dữ liệu đầy đủ    │  
│   nhưng thực ra đã mất 50 đơn hàng                                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Khi nào dùng?
- [x] Khi bạn **chỉ cần dữ liệu hoàn chỉnh**, bỏ qua dòng thiếu quan hệ
- [x] Báo cáo tài chính, doanh thu (không chấp nhận dữ liệu thiếu)
- [x] Khi đã chắc chắn **dữ liệu sạch**, mọi FK đều hợp lệ
- [ ] **KHÔNG** dùng khi cần phát hiện dữ liệu mồ côi/thiếu quan hệ

---

## 2. LEFT JOIN — Giữ TẤT CẢ bên trái

### Bản chất
- Trả về **tất cả** dòng từ bảng **trái** (FROM).
- Nếu bảng phải không có dòng khớp → các cột bên phải = **NULL**.
- Số dòng kết quả **≥ số dòng bảng trái** (có thể nhiều hơn nếu 1 dòng trái khớp nhiều dòng phải).

### Cú pháp
```sql
-- Tất cả employees, kể cả chưa có department
SELECT e.first_name, d.department_name
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id;
-- Nhân viên chưa gán phòng → department_name = NULL
```

### Thực tế doanh nghiệp

**a) Tìm khách hàng CHƯA BAO GIỜ mua hàng (Anti-Join Pattern):**
```sql
-- Pattern cực kỳ phổ biến: LEFT JOIN + WHERE ... IS NULL
SELECT
    c.customer_id,
    c.company_name,
    c.email,
    c.registered_date
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
WHERE o.order_id IS NULL;
--                 ↑ lọc chỉ lấy khách KHÔNG có đơn hàng nào
-- → Danh sách khách hàng cần chạy chiến dịch marketing re-engagement
```

**b) Báo cáo đầy đủ — không được mất dòng nào:**
```sql
-- Tất cả sản phẩm + doanh thu (kể cả sản phẩm chưa bán được)
SELECT
    p.product_name,
    p.category_id,
    COALESCE(SUM(o.quantity), 0)                    AS tong_ban,
    COALESCE(SUM(o.quantity * p.unit_price), 0)      AS doanh_thu
FROM products p
LEFT JOIN orders o ON p.product_id = o.product_id
GROUP BY p.product_name, p.category_id
ORDER BY doanh_thu DESC;
-- → Sản phẩm chưa bán: tong_ban = 0, doanh_thu = 0 (nhờ COALESCE)
-- → Nếu dùng INNER JOIN thì sản phẩm chưa bán sẽ BIẾN MẤT khỏi báo cáo!
```

**c) Data Quality Check — phát hiện dữ liệu mồ côi:**
```sql
-- Tìm đơn hàng có product_id không tồn tại trong bảng products
-- (dữ liệu bẩn, FK bị vi phạm)
SELECT
    o.order_id,
    o.product_id,
    o.order_date
FROM orders o
LEFT JOIN products p ON o.product_id = p.product_id
WHERE p.product_id IS NULL;
-- → Nếu có kết quả = dữ liệu bẩn cần xử lý trong ETL pipeline
```

**d) Enrichment trong ETL — làm giàu dữ liệu:**
```sql
-- Làm giàu bảng fact_orders với thông tin dimension
-- Giữ TẤT CẢ orders, bổ sung thông tin nếu có
SELECT
    o.order_id,
    o.order_date,
    o.quantity,
    COALESCE(c.company_name, 'Unknown')    AS customer_name,
    COALESCE(c.country, 'Unknown')         AS country,
    COALESCE(p.product_name, 'Unknown')    AS product_name,
    COALESCE(p.category_id, -1)            AS category_id
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.customer_id
LEFT JOIN products  p ON o.product_id  = p.product_id;
-- → Không mất đơn hàng nào, cột thiếu thông tin → gán giá trị mặc định
```

### Lưu ý

**Bẫy #1 — WHERE phá hỏng LEFT JOIN:**
```sql
-- SAI: WHERE trên bảng phải -> biến LEFT JOIN thành INNER JOIN!
SELECT e.first_name, d.department_name
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id
WHERE d.location = 'Hanoi';
-- → Nhân viên không có department → d.location = NULL → bị WHERE loại bỏ
-- → Kết quả giống INNER JOIN!

-- ĐÚNG: đặt điều kiện vào ON clause
SELECT e.first_name, d.department_name
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id
                       AND d.location = 'Hanoi';
-- → Giữ TẤT CẢ nhân viên
-- → Chỉ ghép department ở Hanoi, phòng ban ở nơi khác → NULL
```

**Bẫy #2 — LEFT JOIN gây nhân bản dòng:**
```sql
-- Nếu 1 customer có 5 orders → LEFT JOIN tạo ra 5 dòng cho customer đó
-- Khi COUNT(*) hoặc SUM() → kết quả bị PHÌNH TO

-- SAI: đếm sai vì bị nhân bản
SELECT c.company_name, COUNT(*) AS total  -- đếm cả dòng NULL!
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.company_name;

-- ĐÚNG: đếm cột cụ thể từ bảng phải (NULL không bị đếm)
SELECT c.company_name, COUNT(o.order_id) AS total_orders
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.company_name;
```

### Khi nào dùng?
- [x] **Phổ biến nhất** — dùng trong ~70% trường hợp thực tế
- [x] Báo cáo toàn diện: "tất cả X, kèm thông tin Y nếu có"
- [x] Anti-Join: tìm dữ liệu mồ côi (`LEFT JOIN + WHERE ... IS NULL`)
- [x] ETL enrichment: làm giàu dữ liệu mà không mất dòng gốc
- [x] Data Quality: phát hiện FK bị vi phạm, dữ liệu bẩn

---

## 3. RIGHT JOIN — Giữ TẤT CẢ bên phải

### Bản chất
- Giống hệt LEFT JOIN nhưng **đảo ngược**: giữ tất cả bảng **phải**.
- Bảng trái không khớp → các cột bên trái = **NULL**.
- **Thực tế ít dùng** vì có thể đổi thứ tự bảng rồi dùng LEFT JOIN.

### Cú pháp
```sql
-- Tất cả departments, kể cả chưa có employee nào
SELECT e.first_name, d.department_name
FROM employees e
RIGHT JOIN departments d ON e.department_id = d.id;
```

### Tương đương LEFT JOIN (chỉ đổi thứ tự bảng)
```sql
-- RIGHT JOIN:
SELECT e.first_name, d.department_name
FROM employees e
RIGHT JOIN departments d ON e.department_id = d.id;

-- ↕ Kết quả GIỐNG HỆT nhau ↕

-- LEFT JOIN (đổi thứ tự FROM):
SELECT e.first_name, d.department_name
FROM departments d
LEFT JOIN employees e ON d.id = e.department_id;
```

### Thực tế doanh nghiệp

**a) Khi JOIN nhiều bảng và muốn giữ bảng CUỐI CÙNG:**
```sql
-- Tìm tất cả phòng ban + số nhân viên (kể cả phòng chưa có ai)
-- Khi viết query dài, bảng dimension ở cuối → dùng RIGHT JOIN tiện hơn đổi lại
SELECT
    d.department_name,
    COUNT(e.id) AS so_nhan_vien
FROM employees e
JOIN project_assignments pa ON e.id = pa.employee_id
RIGHT JOIN departments d ON e.department_id = d.id
GROUP BY d.department_name
ORDER BY so_nhan_vien;
-- → Phòng ban chưa có nhân viên nào vẫn xuất hiện với so_nhan_vien = 0
```

### Lưu ý

```
┌───────────────────────────────────────────────────────────────────┐
│ Trong thực tế doanh nghiệp, RIGHT JOIN RẤT ÍT được dùng.          │
│                                                                   │
│ Lý do:                                                            │
│ 1. Đọc code khó hơn — não người quen đọc "giữ bên trái"           │
│ 2. LEFT JOIN làm được y hệt — chỉ cần đổi thứ tự bảng             │
│ 3. Nhiều team có coding standard cấm RIGHT JOIN                   │
│ 4. Code review dễ gây nhầm lẫn                                    │
│                                                                   │
│ → Quy tắc: LUÔN dùng LEFT JOIN, đổi thứ tự bảng nếu cần.          │
│   RIGHT JOIN chỉ dùng khi JOIN chuỗi dài, đổi thứ tự quá rối.     │
└───────────────────────────────────────────────────────────────────┘
```

### Khi nào dùng?
- [ ] Hầu như **không dùng** — thay bằng LEFT JOIN + đổi thứ tự bảng
- [ ] Chỉ dùng khi query đã JOIN nhiều bảng, đổi lại thứ tự quá phức tạp
- [x] Biết để **đọc hiểu** code của người khác

---

## 4. FULL OUTER JOIN — Giữ TẤT CẢ cả hai bên

### Bản chất
- Trả về **tất cả** dòng từ **cả hai** bảng.
- Dòng nào không khớp ở bên nào → cột bên đó = **NULL**.
- Kết quả = LEFT JOIN ∪ RIGHT JOIN (hợp của cả hai).

### Cú pháp
```sql
SELECT e.first_name, d.department_name
FROM employees e
FULL OUTER JOIN departments d ON e.department_id = d.id;
-- Kết quả có 3 loại dòng:
-- 1. Nhân viên CÓ phòng ban         → cả 2 cột có giá trị
-- 2. Nhân viên CHƯA gán phòng ban   → department_name = NULL
-- 3. Phòng ban CHƯA có nhân viên    → first_name = NULL
```

### Thực tế doanh nghiệp

**a) Data Reconciliation — Đối soát dữ liệu giữa 2 hệ thống:**
```sql
-- So khớp dữ liệu giữa hệ thống ERP và Data Warehouse
-- → Tìm bản ghi chỉ có ở 1 bên (bất đồng bộ)
SELECT
    erp.order_id   AS erp_order,
    dw.order_id    AS dw_order,
    CASE
        WHEN erp.order_id IS NULL THEN 'Chi co trong DW (du)'
        WHEN dw.order_id  IS NULL THEN 'Chi co trong ERP (thieu)'
        WHEN erp.amount <> dw.amount THEN 'So tien khong khop'
        ELSE 'Khop'
    END AS trang_thai
FROM erp_orders erp
FULL OUTER JOIN dw_orders dw ON erp.order_id = dw.order_id
WHERE erp.order_id IS NULL
   OR dw.order_id IS NULL
   OR erp.amount <> dw.amount;
-- → Báo cáo đối soát: tìm tất cả bất thường giữa 2 nguồn dữ liệu
```

**b) Merge 2 nguồn dữ liệu — hợp nhất không mất dòng:**
```sql
-- Hợp nhất dữ liệu khách hàng từ 2 hệ thống (CRM + E-commerce)
SELECT
    COALESCE(crm.customer_id, ecom.customer_id) AS customer_id,
    COALESCE(crm.email, ecom.email)             AS email,
    crm.phone                                    AS crm_phone,
    ecom.last_purchase_date,
    CASE
        WHEN crm.customer_id IS NOT NULL AND ecom.customer_id IS NOT NULL
            THEN 'Cả hai hệ thống'
        WHEN crm.customer_id IS NOT NULL
            THEN 'Chỉ CRM'
        ELSE 'Chỉ E-commerce'
    END AS nguon
FROM crm_customers crm
FULL OUTER JOIN ecom_customers ecom ON crm.email = ecom.email;
-- → Không mất khách hàng nào dù chỉ tồn tại ở 1 hệ thống
```

**c) Data Quality Dashboard — kiểm tra toàn diện:**
```sql
-- Đếm: bao nhiêu orders khớp, bao nhiêu mồ côi mỗi bên?
SELECT
    COUNT(*)                                              AS tong,
    COUNT(o.order_id)                                     AS co_order,
    COUNT(c.customer_id)                                  AS co_customer,
    COUNT(CASE WHEN o.order_id IS NULL THEN 1 END)        AS customer_khong_order,
    COUNT(CASE WHEN c.customer_id IS NULL THEN 1 END)     AS order_khong_customer,
    COUNT(CASE WHEN o.order_id IS NOT NULL
               AND c.customer_id IS NOT NULL THEN 1 END) AS khop_ca_hai
FROM customers c
FULL OUTER JOIN orders o ON c.customer_id = o.customer_id;
```

### Lưu ý

```
┌───────────────────────────────────────────────────────────────────┐
│ FULL OUTER JOIN có thể tạo ra SỐ DÒNG RẤT LỚN!                    │
│                                                                   │
│ Bảng A: 100K dòng + Bảng B: 200K dòng                             │
│ → Kết quả có thể lên tới 300K dòng (nếu không dòng nào khớp)      │
│                                                                   │
│ → Luôn kiểm tra COUNT(*) trước khi SELECT *                       │
│ → Dùng EXPLAIN ANALYZE để đánh giá performance                    │
│                                                                   │
│ Luu y: MySQL KHONG ho tro FULL OUTER JOIN!                        │
│ → Phải giả lập bằng: LEFT JOIN UNION RIGHT JOIN                   │
│ → PostgreSQL, SQL Server, Oracle hỗ trợ đầy đủ                    │
└───────────────────────────────────────────────────────────────────┘
```

### Khi nào dùng?
- [x] **Đối soát dữ liệu** giữa 2 hệ thống (ERP <-> DW, CRM <-> E-commerce)
- [x] **Merge/hợp nhất** dữ liệu từ nhiều nguồn trong ETL
- [x] **Data Quality audit**: phát hiện bất thường 2 chiều
- [ ] **KHÔNG** dùng cho báo cáo thông thường (quá nhiều NULL, khó đọc)
- [ ] **KHÔNG** dùng khi chỉ cần kiểm tra 1 chiều (dùng LEFT JOIN)

---

## So Sánh Tổng Hợp 4 Loại JOIN

```
┌────────────────┬──────────────┬──────────────┬──────────────────────────┐
│ Loại JOIN      │ Giữ bảng nào │ NULL xuất    │ Dùng khi                 │
│                │              │ hiện ở đâu?  │                          │
├────────────────┼──────────────┼──────────────┼──────────────────────────┤
│ INNER JOIN     │ Chỉ phần     │ Không có     │ Báo cáo chính xác,       │
│                │ khớp nhau    │ NULL do JOIN │ dữ liệu đã sạch          │
├────────────────┼──────────────┼──────────────┼──────────────────────────┤
│ LEFT JOIN      │ TẤT CẢ      │ Cột bảng     │ Báo cáo toàn diện,        │
│                │ bảng trái    │ phải = NULL  │ ETL enrichment,          │
│                │              │              │ tìm dữ liệu mồ côi       │
├────────────────┼──────────────┼──────────────┼──────────────────────────┤
│ RIGHT JOIN     │ TẤT CẢ      │ Cột bảng     │ Hầu như không dùng,       │
│                │ bảng phải    │ trái = NULL  │ thay bằng LEFT JOIN      │
├────────────────┼──────────────┼──────────────┼──────────────────────────┤
│ FULL OUTER     │ TẤT CẢ      │ Cả hai bên   │ Đối soát dữ liệu,         │
│ JOIN           │ cả 2 bảng   │ đều có thể   │ merge 2 nguồn,            │
│                │              │ NULL         │ data quality audit       │
└────────────────┴──────────────┴──────────────┴──────────────────────────┘
```

### Tần suất sử dụng trong doanh nghiệp
```
LEFT JOIN       ████████████████████████████████████  ~60-70%
INNER JOIN      ██████████████████                    ~25-30%
FULL OUTER JOIN ██                                    ~3-5%
RIGHT JOIN      █                                     ~1-2%
```

---

## CROSS JOIN — Tích Descartes (mọi tổ hợp)

```sql
-- Mỗi dòng bảng A × mỗi dòng bảng B
SELECT e.first_name, p.project_name
FROM employees e
CROSS JOIN projects p;
-- 10 employees × 5 projects = 50 dòng kết quả

-- Use case: tạo bảng lịch (Date Dimension) × tất cả sản phẩm
SELECT d.date, p.product_id, p.product_name
FROM date_dimension d
CROSS JOIN products p;
-- → Tạo khung để LEFT JOIN doanh thu vào → sản phẩm không bán ngày nào = 0
```

## SELF JOIN — Bảng join với chính nó

```sql
-- Tìm nhân viên và manager (cây phân cấp)
SELECT
    e.first_name  AS employee,
    m.first_name  AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
-- CEO (manager_id = NULL) → manager = NULL
```

## JOIN với nhiều bảng

```sql
-- Khi nối 3+ bảng, suy nghĩ từng bước:
-- Bước 1: employees ↔ departments
-- Bước 2: kết quả bước 1 ↔ project_assignments
-- Bước 3: kết quả bước 2 ↔ projects
SELECT
    e.first_name,
    d.department_name,
    p.project_name
FROM employees e
JOIN departments d ON e.department_id = d.id
JOIN project_assignments pa ON e.id = pa.employee_id
JOIN projects p ON pa.project_id = p.id;
```

---

## Tips & Best Practices

### Cơ bản
- `JOIN` mặc định là `INNER JOIN`
- Luôn dùng **alias** (`e`, `d`) khi JOIN nhiều bảng
- `LEFT JOIN` là loại thường dùng nhất trong thực tế
- Chú ý **NULL** khi dùng LEFT/RIGHT/FULL JOIN

### Xử lý NULL sau JOIN
```sql
-- COALESCE: thay NULL bằng giá trị mặc định
COALESCE(d.department_name, 'Chưa gán')

-- COUNT(cột): không đếm NULL (khác COUNT(*) đếm cả NULL)
COUNT(o.order_id)   -- ĐÚNG: chỉ đếm order thực sự có
COUNT(*)            -- SAI: đếm cả dòng NULL do LEFT JOIN

-- IS NULL / IS NOT NULL: lọc dòng khớp/không khớp
WHERE o.order_id IS NULL      -- lấy dòng KHÔNG khớp (anti-join)
WHERE o.order_id IS NOT NULL  -- lấy dòng CÓ khớp (semi-join)
```

### Performance
```
1. Luôn JOIN trên cột có INDEX (thường là PRIMARY KEY, FOREIGN KEY)
2. JOIN bảng nhỏ trước, bảng lớn sau (query optimizer thường tự xử lý)
3. Lọc WHERE trước khi JOIN nếu có thể (giảm số dòng cần JOIN)
4. Tránh JOIN trên cột kiểu TEXT — chậm hơn INTEGER rất nhiều
5. EXPLAIN ANALYZE để kiểm tra query plan
```

### Quy tắc vàng cho Data Engineer
```
┌───────────────────────────────────────────────────────────────┐
│ 1. Mặc định dùng LEFT JOIN → không mất dữ liệu                │
│ 2. Dùng INNER JOIN khi CHẮC CHẮN dữ liệu sạch                 │
│ 3. KHÔNG dùng RIGHT JOIN → đổi thứ tự bảng + LEFT JOIN        │
│ 4. FULL OUTER JOIN chỉ dùng cho đối soát / merge              │
│ 5. Luôn dùng COALESCE cho cột có thể NULL sau JOIN            │
│ 6. COUNT(cot_cu_the) thay vì COUNT(*) khi có LEFT JOIN        │
│ 7. Kiểm tra số dòng TRƯỚC và SAU JOIN → phát hiện data loss   │
└───────────────────────────────────────────────────────────────┘
```
