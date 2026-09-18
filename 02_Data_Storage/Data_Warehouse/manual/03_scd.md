# 📖 SCD — Slowly Changing Dimensions

> Dimension data thay đổi theo thời gian (VD: khách hàng đổi địa chỉ). SCD định nghĩa cách xử lý thay đổi này.

## SCD Type 1 — Overwrite (ghi đè)

Chỉ giữ giá trị **mới nhất**, mất lịch sử.

```sql
-- Khách hàng đổi thành phố từ HCM → HN
UPDATE dim_customer
SET city = 'Hà Nội'
WHERE customer_id = 100;
```

| customer_id | name | city | ← Sau update |
|------------|------|------|
| 100 | An | **Hà Nội** | (HCM bị mất) |

## SCD Type 2 — Add new row (thêm dòng mới)

Giữ **toàn bộ lịch sử**, mỗi thay đổi = dòng mới.

```sql
-- Đánh dấu dòng cũ hết hiệu lực
UPDATE dim_customer
SET is_current = FALSE, end_date = CURRENT_DATE
WHERE customer_id = 100 AND is_current = TRUE;

-- Thêm dòng mới
INSERT INTO dim_customer (customer_id, name, city, start_date, end_date, is_current)
VALUES (100, 'An', 'Hà Nội', CURRENT_DATE, '9999-12-31', TRUE);
```

| surrogate_key | customer_id | name | city | start_date | end_date | is_current |
|--------------|------------|------|------|-----------|----------|-----------|
| 1001 | 100 | An | HCM | 2023-01-01 | 2024-06-15 | FALSE |
| 1002 | 100 | An | **Hà Nội** | 2024-06-15 | 9999-12-31 | **TRUE** |

## SCD Type 3 — Add new column (thêm cột)

Giữ giá trị **hiện tại + trước đó** (chỉ 1 level lịch sử).

```sql
ALTER TABLE dim_customer ADD COLUMN previous_city VARCHAR(50);

UPDATE dim_customer
SET previous_city = city, city = 'Hà Nội'
WHERE customer_id = 100;
```

| customer_id | name | city | previous_city |
|------------|------|------|--------------|
| 100 | An | **Hà Nội** | HCM |

## So sánh

| | Type 1 | Type 2 | Type 3 |
|--|--------|--------|--------|
| Lịch sử | ❌ Mất | ✅ Đầy đủ | ⚠️ 1 level |
| Storage | Nhỏ | Lớn (nhiều dòng) | Nhỏ |
| Complexity | Đơn giản | Phức tạp | Trung bình |
| Dùng khi | Data không quan trọng lịch sử | Cần audit trail, BI | Hiếm dùng |

> 🎯 **Thực tế**: **Type 2** phổ biến nhất trong Data Warehouse vì giữ được toàn bộ lịch sử cho phân tích.
