## 2. JOIN — Kết hợp bảng

### 2.1 Các loại JOIN

```sql
-- INNER JOIN — chỉ lấy records match cả 2 bảng
SELECT o.id, c.name, o.total
FROM orders o
INNER JOIN customers c ON o.customer_id = c.id;

-- LEFT JOIN — tất cả records bảng trái + match bảng phải
SELECT c.name, COUNT(o.id) AS order_count
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
GROUP BY c.name;

-- RIGHT JOIN — ngược lại LEFT JOIN
-- FULL OUTER JOIN — tất cả records cả 2 bảng

-- CROSS JOIN — tích Descartes (mỗi row bảng A × mỗi row bảng B)
SELECT d.date, p.product_name
FROM dates d
CROSS JOIN products p;

-- SELF JOIN — join bảng với chính nó
SELECT
    e.name AS employee,
    m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
```

### 2.2 JOIN nhiều bảng

```sql
SELECT
    o.order_id,
    c.customer_name,
    p.product_name,
    oi.quantity,
    oi.unit_price
FROM orders o
JOIN customers c ON o.customer_id = c.id
JOIN order_items oi ON o.id = oi.order_id
JOIN products p ON oi.product_id = p.id
WHERE o.order_date >= '2024-01-01';
```

**⚠️ Lưu ý:**
- Luôn dùng **alias** cho table names khi JOIN
- INNER JOIN = JOIN (mặc định)
- Cẩn thận **data duplication** khi JOIN one-to-many
- Kiểm tra **NULL handling** trong JOIN conditions

---
