# Kiến Trúc & Tối Ưu PostgreSQL

Thư mục này đi sâu vào cách PostgreSQL hoạt động bên trong và cách tối ưu hiệu năng cho Data Engineering.

File `08_postgresql.md` trong thư mục `manual/` đã cover phần cài đặt, kết nối và quản trị cơ bản. Thư mục này sẽ tập trung vào kiến trúc nội bộ (Internal Architecture) và Performance Tuning.

## Danh sách tài liệu

| File | Nội dung |
|------|----------|
| `01_architecture_overview.md` | Kiến trúc tổng quan: các thành phần chính (Process, Memory, Storage) |
| `02_query_lifecycle.md` | Vòng đời của 1 câu query: từ lúc gõ SQL đến lúc nhận kết quả |
| `03_mvcc_and_vacuum.md` | MVCC (Multi-Version Concurrency Control) và cơ chế VACUUM |
| `04_indexing_deep_dive.md` | Các loại Index (B-tree, Hash, GIN, GiST, BRIN) và khi nào dùng loại nào |
| `05_explain_and_tuning.md` | Đọc hiểu EXPLAIN ANALYZE và các chiến lược tối ưu query |
