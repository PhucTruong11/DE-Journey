# 📖 DDL & DML — Tạo/Sửa Bảng & Dữ Liệu

## DDL — Data Definition Language (cấu trúc bảng)

### CREATE TABLE

```sql
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE,
    salary NUMERIC(10, 2) DEFAULT 0,
    department_id INTEGER REFERENCES departments(id),
    hire_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true
);
```

### ALTER TABLE

```sql
-- Thêm cột
ALTER TABLE employees ADD COLUMN phone VARCHAR(20);

-- Xóa cột
ALTER TABLE employees DROP COLUMN phone;

-- Đổi kiểu dữ liệu
ALTER TABLE employees ALTER COLUMN salary TYPE DECIMAL(12, 2);

-- Thêm constraint
ALTER TABLE employees ADD CONSTRAINT salary_positive CHECK (salary >= 0);

-- Đổi tên cột
ALTER TABLE employees RENAME COLUMN first_name TO fname;
```

### DROP & TRUNCATE

```sql
DROP TABLE employees;            -- Xóa bảng hoàn toàn
DROP TABLE IF EXISTS employees;  -- Xóa nếu tồn tại
TRUNCATE TABLE employees;        -- Xóa tất cả dữ liệu, giữ cấu trúc
```

---

## DML — Data Manipulation Language (dữ liệu)

### INSERT

```sql
-- Insert 1 dòng
INSERT INTO employees (first_name, last_name, salary)
VALUES ('Truong', 'Nguyen', 55000);

-- Insert nhiều dòng
INSERT INTO employees (first_name, last_name, salary)
VALUES
    ('An', 'Tran', 60000),
    ('Binh', 'Le', 52000),
    ('Cuong', 'Pham', 48000);

-- Insert từ query
INSERT INTO senior_employees
SELECT * FROM employees WHERE salary > 80000;
```

### UPDATE

```sql
-- Update có điều kiện
UPDATE employees SET salary = salary * 1.1 WHERE department = 'Engineering';

-- Update nhiều cột
UPDATE employees
SET salary = 70000, department = 'Senior Engineering'
WHERE id = 42;
```

### DELETE

```sql
DELETE FROM employees WHERE is_active = false;
DELETE FROM employees WHERE hire_date < '2020-01-01';
```

---

## INDEX — Tăng tốc truy vấn

```sql
-- Tạo index
CREATE INDEX idx_emp_department ON employees(department);
CREATE INDEX idx_emp_salary ON employees(salary);

-- Composite index
CREATE INDEX idx_emp_dept_salary ON employees(department, salary);

-- Unique index
CREATE UNIQUE INDEX idx_emp_email ON employees(email);

-- Xóa index
DROP INDEX idx_emp_department;
```

---

## 💡 Tips

- `TRUNCATE` nhanh hơn `DELETE` vì không log từng dòng
- Luôn có `WHERE` trong `UPDATE`/`DELETE` — không có WHERE = sửa/xóa TẤT CẢ
- Index giúp SELECT nhanh hơn nhưng làm INSERT/UPDATE chậm hơn
- Đặt `NOT NULL` cho cột bắt buộc, `DEFAULT` cho giá trị mặc định
