# 📖 JOINs — Kết Hợp Nhiều Bảng

## Các Loại JOIN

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

## INNER JOIN — Chỉ lấy dòng khớp nhau

```sql
SELECT e.first_name, d.department_name
FROM employees e
INNER JOIN departments d ON e.department_id = d.id;
```

## LEFT JOIN — Tất cả bên trái + khớp bên phải

```sql
-- Tất cả employees, kể cả chưa có department
SELECT e.first_name, d.department_name
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id;
```

## RIGHT JOIN — Tất cả bên phải + khớp bên trái

```sql
-- Tất cả departments, kể cả chưa có employee nào
SELECT e.first_name, d.department_name
FROM employees e
RIGHT JOIN departments d ON e.department_id = d.id;
```

## FULL OUTER JOIN — Tất cả cả hai bên

```sql
SELECT e.first_name, d.department_name
FROM employees e
FULL OUTER JOIN departments d ON e.department_id = d.id;
```

## CROSS JOIN — Tích Descartes (mọi tổ hợp)

```sql
SELECT e.first_name, p.project_name
FROM employees e
CROSS JOIN projects p;
```

## SELF JOIN — Bảng join với chính nó

```sql
-- Tìm nhân viên và manager của họ
SELECT e.first_name AS employee, m.first_name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
```

## JOIN với nhiều bảng

```sql
SELECT e.first_name, d.department_name, p.project_name
FROM employees e
JOIN departments d ON e.department_id = d.id
JOIN project_assignments pa ON e.id = pa.employee_id
JOIN projects p ON pa.project_id = p.id;
```

---

## 💡 Tips

- `JOIN` mặc định là `INNER JOIN`
- Luôn dùng **alias** (`e`, `d`) khi JOIN nhiều bảng
- `LEFT JOIN` là loại thường dùng nhất trong thực tế
- Chú ý **NULL** khi dùng LEFT/RIGHT/FULL JOIN
