## 7. Tips & Best Practices

### Viết SQL tốt
- Luôn dùng **UPPERCASE cho keywords**: `SELECT`, `FROM`, `WHERE`
- Dùng **alias** có ý nghĩa, tránh `t1`, `t2`
- **Indent** và format SQL rõ ràng
- Comment giải thích logic phức tạp
- Tránh `SELECT *` trong production — luôn chỉ rõ columns

### Performance
- Dùng `EXPLAIN ANALYZE` trước khi chạy query nặng
- Index các columns dùng trong `WHERE`, `JOIN`, `ORDER BY`
- Tránh dùng functions trên indexed columns trong WHERE: `WHERE YEAR(date) = 2024` ❌ → `WHERE date >= '2024-01-01' AND date < '2025-01-01'` ✅
- Hạn chế `DISTINCT` — nếu cần, xem lại logic JOIN
- Dùng `EXISTS` thay vì `IN` cho subquery lớn

### Data Engineering specific
- Hiểu khi nào dùng **incremental load** vs **full refresh**
- Master **UPSERT** pattern (INSERT ON CONFLICT)
- Dùng **CTE** để chia query phức tạp thành các bước logic
- Dùng **Window Functions** cho time-series analysis
- Hiểu **idempotent queries** — chạy lại cho kết quả giống nhau

---
