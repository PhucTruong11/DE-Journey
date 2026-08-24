## 5. Database Design — Best Practices

### Naming Conventions
```
✅ Tốt:
- Table: snake_case, số nhiều → customers, order_items
- Column: snake_case → first_name, created_at
- PK: id hoặc table_id → customer_id
- FK: referenced_table_id → customer_id
- Index: idx_table_column → idx_orders_customer_id
- Boolean: is_/has_ prefix → is_active, has_permission

❌ Tránh:
- CamelCase, PascalCase cho table/column
- Abbreviations không rõ ràng: cust_nm, ord_dt
- Reserved words: user, order, date (dùng users, orders, event_date)
```

### Schema Design Tips
- Luôn có `id` (PK), `created_at`, `updated_at`
- Dùng `TIMESTAMPTZ` cho mọi timestamp
- Dùng `DECIMAL` cho tiền tệ
- Dùng `UUID` khi cần globally unique ID
- Thêm `CHECK` constraints cho business rules
- Dùng `ENUM` type hoặc reference table cho fixed values

---
