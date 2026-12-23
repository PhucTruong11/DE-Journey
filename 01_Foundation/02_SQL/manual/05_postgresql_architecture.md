# 05 · PostgreSQL architecture: đọc query và đọc nguồn có kiểm soát

PostgreSQL có thể là OLTP source, đích dữ liệu nhỏ hoặc query service. DE cần hiểu nơi query dùng CPU/I/O, rows có nhất quán không và extract ảnh hưởng nguồn thế nào; chưa cần database administration toàn diện.

## 1. Query đi qua đâu?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Client / loader connection"] --> P["Parse + analyze + rewrite"]
    P --> O["Planner: scan / join / sort strategy"]
    O --> E["Executor + MVCC visibility"]
    E <--> B["Shared buffers: table/index pages"]
    B <--> D["OS cache / persistent storage"]
    E --> R["Rows truyền về client"]
    ST["Statistics + cost assumptions"] -.-> O
    TX["Transaction snapshot / isolation"] -.-> E
```

Client gửi query; backend xử lý syntax/names/types, rewrite và chọn plan. Executor chạy plan, đọc pages cần thiết và trả rows. SQL viết một thứ tự không bắt optimizer dùng đúng thứ tự scan/JOIN đó. Có query được thực thi song song; sơ đồ giữ ở mức trách nhiệm.

**Shared buffers** là cache pages của PostgreSQL; miss ở đây có thể được OS cache đáp ứng trước khi cần physical disk. Network, client fetch, CPU, sorting, locks/contention và I/O đều có thể giới hạn một lần extract. Không nhìn thời gian query rồi kết luận ngay “disk chậm”.

## 2. Heap, indexes và WAL

| Thành phần | Ý nghĩa với query/ingestion |
| --- | --- |
| Heap/table pages | Rows/tuple versions nằm trong pages; đọc nhiều rows/cột có chi phí |
| Index | Cấu trúc access riêng giúp tìm candidates theo access pattern |
| Visibility | Tuple version có được transaction nhìn thấy không? |
| WAL | Thông tin phục hồi/replication của thay đổi; không phải bảng audit nghiệp vụ |

Index scan thường định vị row candidates rồi truy cập heap/visibility phù hợp. Index-only scan có thể tránh một phần heap access khi dữ liệu/visibility map đáp ứng, không cam kết mọi query có index đều đọc không chạm table.

WAL/logical decoding có thể phục vụ CDC qua connector phù hợp; cần cấu hình, quyền, position/retention và recovery riêng. Có `updated_at` chỉ là một tín hiệu polling nếu nó đáng tin, không đồng nghĩa đã có CDC.

## 3. MVCC và snapshot của một lần extract

MVCC giữ các tuple versions và áp visibility theo transaction snapshot/isolation. Readers không nhìn một “file hiện tại” đơn giản giống nhau cho mọi statements.

| Isolation / cách đọc | Hệ quả cần hiểu |
| --- | --- |
| Read Committed | Các statements trong cùng transaction có thể thấy snapshots khác nhau |
| Repeatable Read | Các reads của transaction dùng snapshot nhất quán theo semantics PostgreSQL |
| Nhiều connections/nguồn | Không tự chia sẻ cùng snapshot chỉ vì scheduler chạy gần nhau |
| Replica | Có thể giảm một loại tải trên primary nhưng có lag/consistency và resource constraints riêng |

Extract orders rồi items bằng nhiều statements không cùng snapshot có thể đọc order ở thời điểm A nhưng items sau thay đổi ở thời điểm B. Chọn transaction/snapshot hoặc source protocol phù hợp yêu cầu; không giả định pagination nhiều requests là một ảnh chụp nhất quán.

Transaction đọc dài có thể giữ versions cũ cần thiết lâu hơn, làm tăng áp lực cleanup/storage. Snapshot nhất quán là một đánh đổi với tải/retention/latency, không lý do giữ transaction mở vô hạn.

## 4. Source extraction và cursor

Chốt full snapshot hay incremental từ source contract. Nếu timestamp có ties, cursor một cột có thể bỏ rows; composite cursor/tie-break hỗ trợ đọc ổn định trong scope đã xác định.

Ví dụ SELECT tự chứa, dùng PostgreSQL/SQLite với timestamps TEXT cùng ISO UTC format **chỉ cho fixture**:

```sql
WITH source_orders(order_id, updated_at) AS (
    VALUES ('O1', '2026-10-26T08:00:00Z'),
           ('O2', '2026-10-26T08:00:00Z'),
           ('O3', '2026-10-26T09:00:00Z')
)
SELECT order_id, updated_at
FROM source_orders
WHERE updated_at > '2026-10-26T08:00:00Z'
   OR (updated_at = '2026-10-26T08:00:00Z' AND order_id > 'O1')
ORDER BY updated_at, order_id;
-- Expected: O2, rồi O3; row O2 cùng timestamp không bị bỏ.
```

Trong hệ thống thật, dùng timestamp types/timezone và key ordering phù hợp. Composite cursor chưa giải quyết source timestamp không monotonic, transaction commit muộn, deletes hoặc source sửa record mà không đổi timestamp. Cần overlap/reconciliation hoặc CDC/snapshot protocol theo khả năng nguồn. Chỉ advance checkpoint theo sink commit protocol, không theo wall clock của scheduler.

## 5. Index được chọn vì query pattern

| Pattern | Cân nhắc |
| --- | --- |
| Lookup ít rows bằng key/range | Index phù hợp có thể giảm pages cần đọc |
| Scan phần lớn table | Sequential scan có thể hợp lý hơn index access |
| Filter/order nhiều cột | Thứ tự cột và loại index phụ thuộc predicates/order/access pattern |
| Cast/expression trên cột filter | Có thể không dùng index thường như mong đợi; expression index là quyết định riêng |
| Writes/update nhiều | Thêm index tăng công việc ghi, storage và maintenance |

Index không sửa JOIN fan-out nghiệp vụ; query nhanh nhưng sai grain vẫn sai. Không thêm index mọi cột hoặc ép planner dùng index chỉ vì thấy sequential scan.

## 6. Statistics, vacuum và query plan

`ANALYZE` cập nhật statistics để planner ước lượng selectivity/row counts; statistics không phải kiểm đếm chính xác của mọi tổ hợp predicates. Estimates sai có thể kéo theo JOIN/scan strategy không phù hợp.

Update/delete để lại tuple versions; vacuum thu hồi chỗ cho tái sử dụng khi visibility cho phép và hỗ trợ maintenance khác. Vacuum thường không có nghĩa file disk luôn nhỏ lại. Long transactions và nguồn update nhiều liên quan trực tiếp tới việc đọc/extract.

`EXPLAIN` mô tả estimated plan. `EXPLAIN ANALYZE` **thực thi statement** và bổ sung actual measurements; thêm `BUFFERS` để nhìn buffer activity. Với DML, ANALYZE cũng chạy side effects của statement, nên không xem nó là thao tác chỉ mô tả.

Ví dụ **PostgreSQL** tự chứa, không đọc bảng nghiệp vụ:

```sql
EXPLAIN (ANALYZE, BUFFERS)
WITH amounts(amount) AS (
    VALUES (100000), (50000), (80000), (100000)
)
SELECT SUM(amount) AS sales_before_refund FROM amounts;
-- Output là plan, không phải bảng metric; phép tính bên trong = 330000.
-- Không kỳ vọng cùng plan text/cost/timing trên mọi máy hoặc version.
```

| Trường/dấu hiệu | Cách đọc |
| --- | --- |
| Cost / estimated rows | Ước lượng nội bộ; cost không phải milliseconds |
| Actual rows / loops | Rows thường báo theo mỗi loop; xem cả loops để hiểu lượng xử lý |
| Shared hit / read | Hit trong shared buffers hay cần đọc vào buffers; read chưa luôn đồng nghĩa physical disk |
| Rows removed by filter | Có đọc nhiều rồi mới loại không; scope/model có thể giảm input không? |
| JOIN rows phình | Cardinality business sai hay execution strategy tốn? Kiểm tra cả hai |
| Sort/hash spill | Intermediate data/memory limit khiến dùng disk; không tăng memory toàn hệ thống tùy tiện |

Đi từ query pattern → plan → cardinality/scan/JOIN/sort/buffers → thay đổi có lý do. Query chậm có thể do network trả quá nhiều rows; engine runtime chưa chắc là toàn bộ thời gian của loader.

## Điều kiện hiểu đủ

Bạn giải thích một source extract thấy snapshot nào, cursor có giới hạn gì, pages/index/cache tham gia ra sao và plan cho thấy nút thắt nào. Khi analytical scan cạnh tranh OLTP, cân nhắc bounded extracts, replica phù hợp hoặc chuyển compute sang đích phân tích theo requirement.

Nguồn: [MVCC/isolation](https://www.postgresql.org/docs/current/mvcc.html), [Page layout](https://www.postgresql.org/docs/current/storage-page-layout.html), [Indexes](https://www.postgresql.org/docs/current/indexes.html), [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html), [Routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html). Đối chiếu **26/10/2026**.

Tiếp: [06 · Case SQL và reconciliation](06_sql_case_and_reconciliation.md).
