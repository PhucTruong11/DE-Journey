# SQL — Manual Tổng Quan

> Folder này chứa toàn bộ tài liệu học SQL từ cơ bản đến nâng cao, phục vụ cho vai trò **Data Engineer**.

---

## Mục Tiêu

- Nắm vững SQL queries: SELECT, WHERE, JOIN, GROUP BY, HAVING
- Thành thạo Window Functions (ROW_NUMBER, RANK, LAG, LEAD)
- Viết được Subquery, CTE (Common Table Expression)
- Hiểu DDL/DML: CREATE, ALTER, INSERT, UPDATE, DELETE
- Tối ưu query: EXPLAIN ANALYZE, Indexing

---

## Cấu Trúc Folder

```
SQL/
├── manual/                ← Bạn đang ở đây
│   ├── README.md          ← Tổng quan & điều hướng
│   ├── 01_select_where.md ← SELECT, WHERE, LIKE, IN, BETWEEN
│   ├── 02_joins.md        ← INNER, LEFT, RIGHT, FULL, CROSS JOIN
│   ├── 03_aggregation.md  ← GROUP BY, HAVING, COUNT, SUM, AVG
│   ├── 04_subquery_cte.md ← Subquery, CTE, EXISTS
│   ├── 05_window_functions.md ← ROW_NUMBER, RANK, LAG, LEAD, SUM OVER
│   ├── 06_ddl_dml.md      ← CREATE, ALTER, INSERT, UPDATE, DELETE
│   ├── 07_advanced.md     ← Index, EXPLAIN, Partitioning, Materialized View
│   ├── 08_postgresql.md   ← Quản trị & Thực hành PostgreSQL
│   └── 09_sql_functions_reference.md ← Tổng hợp toàn bộ các nhóm hàm
├── Manual_SQL/            ← Ảnh chụp tài liệu tham khảo
└── Top_Questions_SQL/     ← Ảnh chụp câu hỏi phỏng vấn SQL
```

---

## Lộ Trình Học

```
1. SELECT & WHERE (cơ bản nhất)
   ↓
2. JOINs (kết hợp nhiều bảng)
   ↓
3. GROUP BY & Aggregation (thống kê)
   ↓
4. Subquery & CTE (query lồng nhau)
   ↓
5. Window Functions (phân tích nâng cao)
   ↓
6. DDL & DML (tạo/sửa bảng & dữ liệu)
   ↓
7. Advanced (tối ưu, indexing)
   ↓
8. SQL Functions Reference (tổng ôn tập các hàm)
```

---

## Liên Kết Với DE_Hub

- Roadmap chi tiết: `DE_Hub/roadmap/level-1-beginner/02_sql/`
- Bài tập thực hành: `DE_Hub/practice/sql/`
- Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| SQLBolt | Interactive | https://sqlbolt.com |
| LeetCode SQL 50 | Practice | https://leetcode.com/studyplan/top-sql-50 |
| HackerRank SQL | Practice | https://www.hackerrank.com/domains/sql |
| Mode SQL Tutorial | Tutorial | https://mode.com/sql-tutorial |
| PostgreSQL Docs | Reference | https://www.postgresql.org/docs/ |
