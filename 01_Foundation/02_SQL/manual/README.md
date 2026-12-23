# SQL · query → JOIN → window → state → engine → case

[Luyện phỏng vấn SQL theo 12 dạng bài](../../../09_DE_Interview/21_sql/README.md) · Mỗi lời giải có dữ liệu giả lập chạy độc lập, cách tính tay và câu hỏi phản biện.

Trước mỗi phép nối, dự đoán số dòng cần giữ. Trước mỗi cửa sổ, chốt tập dòng, thứ tự và cách xử lý đồng hạng. Xem [hướng dẫn window của PostgreSQL](https://www.postgresql.org/docs/current/tutorial-window.html), đối chiếu 14/12/2026.

SQL là kỹ năng cốt lõi để profile nguồn, clean/model sau load, kiểm chứng metric và phục vụ dữ liệu. Học nghĩa của tập rows trước, rồi mới học cách engine tối ưu. Các bài hướng tới DE; không trải thành danh mục mọi hàm SQL hoặc toàn bộ DBA.

## Điều kiện trước khi học

Biết table/row/column, đọc được một CSV/JSON đơn giản và phân biệt đơn hàng với dòng hàng. Có thể đọc các ví dụ `VALUES` ngay trong tài liệu; không cần dựng project, Airflow hoặc Spark trước.

**Dialect:** PostgreSQL là hệ quy chiếu của track. Các SELECT tự chứa dùng `VALUES`/CTE/window để dễ đọc và đối chiếu; phần `ON CONFLICT`, transaction/temp table và `EXPLAIN` ghi rõ PostgreSQL. FULL OUTER JOIN cần engine hỗ trợ. Không suy ra các engine có cùng types, casts, frames, isolation hay DDL semantics.

## Thứ tự tra cứu

| Bước | Đọc | Cần nắm trước khi đi tiếp |
| --- | --- | --- |
| 01 · Query và grain | [01_query_and_grain.md](01_query_and_grain.md) | Logical flow, NULL, JOIN/cardinality, aggregate, CTE/window, money/time |
| 02 · JOIN cho phân tích | [02_joins_for_analysis.md](02_joins_for_analysis.md) | Chọn JOIN theo câu hỏi; fan-out, aggregate facts, EXISTS/NULL, temporal lookup, FULL JOIN đối soát |
| 03 · Window cho phân tích | [03_windows_for_analysis.md](03_windows_for_analysis.md) | Partition/order/frame, ranking, LAG/LEAD, calendar/moving metrics, share và denominator |
| 04 · Modeling và state | [04_modeling_and_state.md](04_modeling_and_state.md) | Fact/dimension/history, current state, source version, upsert/delete, publish |
| 05 · PostgreSQL architecture | [05_postgresql_architecture.md](05_postgresql_architecture.md) | Query/read path, buffers/MVCC, index/plan và source extraction |
| 06 · Ghép case và reconcile | [06_sql_case_and_reconciliation.md](06_sql_case_and_reconciliation.md) | Items/refunds/payments → line/order/day; chứng minh số liệu đúng |
| 07 · Phân tích sản phẩm | [07_ordered_funnel_and_cohorts.md](07_ordered_funnel_and_cohorts.md) | Trình tự sự kiện, thời gian trùng, cohort D7 và mẫu số chưa đủ tuổi |
| 08 · Đọc execution plan | [Ước lượng và số dòng thực tế](08_query_plan_and_cardinality.md) | Phát hiện JOIN nhân dòng, khoảng hiệu lực chồng nhau và chi phí quét |

Bài 01–04 là core trước khi mở rộng dbt/Spark. Bài 05 giải thích tác động của query lên nguồn và hiệu năng; không cần chờ thành DBA mới đọc bài 06. Bài 06 nối các phần thành một flow, không thay metric contract bằng một đoạn SQL chạy được. Các ví dụ có expected output để đọc logic và bẫy dữ liệu, không tách thành project/bài tập.

## SQL nằm ở đâu trong hệ thống?

| Stage | Input → output | Trách nhiệm |
| --- | --- | --- |
| Source profiling/extract | Source schema/rows → coverage/key candidates hoặc tập extract | Chọn scope, consistency và tải nguồn |
| Clean/current state | Raw versions → typed records, winner/deletes/rejects | Types, identity, version và time semantics |
| Modeling | Dữ liệu chuẩn + contract → facts/dimensions/marts | Grain, JOIN, business rules và history |
| Validate/publish | Candidate + invariants → release có evidence | Key/reference/coverage/totals đúng trước serving |
| Serving | Release + query scope → metric/consumer output | Denominator, filters, permissions và performance |

## Dấu hiệu đã nắm nền tảng

Bạn giải thích được grain trước/sau mỗi CTE; tại sao JOIN có thể nhân tiền; khi dùng EXISTS thay JOIN; window đang nhìn rows/ngày nào và ties/NULL được xử lý ra sao. Phân biệt current state với history, query đúng với query nhanh; biết late update ảnh hưởng marts/windows nào. Có thể truy một metric về input/logic version và biết engine nào thật sự thực thi SQL.

Procedural SQL sâu, mọi index/access method, tuning flags và replication administration để theo nhu cầu cụ thể. Liên kết: [Python ingestion](../../01_Python/manual/README.md) · [Lộ trình DE](../../../DE_Hub/README.md).
