## 2. Normalization — Chuẩn hóa dữ liệu

### Tại sao cần Normalization?
- Giảm **data redundancy** (trùng lặp)
- Đảm bảo **data integrity** (tính nhất quán)
- Dễ **maintain** và **update**

### Các dạng chuẩn

#### 1NF (First Normal Form)
- Mỗi cell chỉ chứa **1 giá trị** (atomic)
- Có **Primary Key**

```
❌ Trước 1NF:
| id | name | phones              |
|----|------|---------------------|
| 1  | An   | 0901234567, 0987654 |

✅ Sau 1NF:
| id | name | phone      |
|----|------|------------|
| 1  | An   | 0901234567 |
| 1  | An   | 0987654321 |
```

#### 2NF (Second Normal Form)
- Đạt 1NF
- Mọi non-key column phụ thuộc **toàn bộ** PK (không partial dependency)

#### 3NF (Third Normal Form)
- Đạt 2NF
- Không có **transitive dependency** (non-key phụ thuộc non-key khác)

```
❌ Trước 3NF:
| order_id | customer_id | customer_name | customer_city |

✅ Sau 3NF: Tách thành 2 bảng
orders: | order_id | customer_id |
customers: | customer_id | customer_name | customer_city |
```

#### BCNF (Boyce-Codd Normal Form)
- Mọi determinant đều là candidate key
- Phiên bản chặt hơn của 3NF

**⚠️ Lưu ý cho DE:**
- OLTP systems thường normalize đến 3NF
- Data Warehouse thường **denormalize** (Star/Snowflake Schema) để tối ưu query performance
- Hiểu normalization để biết **khi nào nên và không nên** denormalize

---
