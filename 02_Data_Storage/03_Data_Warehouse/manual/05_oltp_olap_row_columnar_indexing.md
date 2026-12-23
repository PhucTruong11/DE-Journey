# 05 · OLTP vs OLAP, lưu trữ dòng/cột, Indexing và Partitioning vs Sharding

**Bài toán.** Khi phỏng vấn vòng nền tảng hoặc thiết kế hệ thống dữ liệu, 3 câu hỏi mở màn gần như chắc chắn xuất hiện: *(1) OLTP khác OLAP ở đâu? (2) Vì sao Parquet/ClickHouse/BigQuery quét phân tích nhanh hơn PostgreSQL? (3) Nên chọn `B-tree`, `BRIN`, `GIN`, `Partitioning` hay `Sharding`?*

## Core · OLTP vs OLAP

| Tiêu chí | OLTP (Giao dịch) | OLAP (Phân tích) |
| --- | --- | --- |
| **Mục đích** | Ghi/sửa từng giao dịch người dùng nhanh, an toàn | Quét và tổng hợp hàng triệu–hàng tỷ dòng để ra quyết định |
| **Đặc điểm query** | Ngắn, chạm vài dòng theo khóa chính (`INSERT/UPDATE/DELETE`, `SELECT ... WHERE id = ?`) | Dài, đọc ít cột nhưng rất nhiều dòng (`GROUP BY`, `JOIN`, `WINDOW`) |
| **Mức chuẩn hóa** | **3NF** (tránh dị thường cập nhật & khóa ghi) | **Star / Galaxy / OBT** (giảm JOIN phức tạp) |
| **Tối ưu lưu trữ** | Row-oriented (lưu theo dòng) | Column-oriented (lưu theo cột) |
| **Rủi ro chính khi trộn tải** | Query `SUM` toàn năm chạy trên OLTP làm khóa I/O, chậm checkout | Cập nhật từng dòng nhỏ lẻ (`UPDATE 1 row`) trên OLAP cực chậm và tốn kém |
| **Ví dụ công nghệ** | PostgreSQL, MySQL, Oracle, SQL Server | BigQuery, Snowflake, ClickHouse, DuckDB, Redshift |

**Quy tắc DE:** không bao giờ chạy báo cáo nặng hay extract full-table không giới hạn trực tiếp trên primary OLTP giờ cao điểm — dùng **read replica**, **CDC** hoặc lịch extract theo incremental/off-peak.

## Core · Row-oriented vs Columnar Storage

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    subgraph ROW["Row-oriented (PostgreSQL / MySQL)"]
        R1["Row 1: id=1, date=12-01, sku=A, net=100"]
        R2["Row 2: id=2, date=12-01, sku=B, net=50"]
        R3["Row 3: id=3, date=12-02, sku=A, net=80"]
    end
    subgraph COL["Columnar (Parquet / ClickHouse / BigQuery)"]
        C1["date: 12-01, 12-01, 12-02"]
        C2["sku:  A, B, A"]
        C3["net:  100, 50, 80"]
    end
```

- **Row-oriented:** Đọc/ghi *trọn 1 đơn hàng* chỉ cần 1 lượt seek trên đĩa → thắng tuyệt đối cho giao dịch OLTP.
- **Columnar:** Câu query `SELECT SUM(net) FROM sales WHERE date = '2026-12-01'` chỉ đọc **2 cột** (`date`, `net`), bỏ qua hoàn toàn hàng chục cột text/JSON nặng. Hơn nữa cùng 1 cột có cùng kiểu dữ liệu lặp lại nên nén cực mạnh bằng **RLE (Run-Length Encoding)**, **Dictionary Encoding** và **Delta Encoding**, kèm **min/max statistics** ở từng row group để bỏ qua cả khối dữ liệu không khớp filter (*predicate pushdown*).

## Core · PostgreSQL / SQL Indexing Internals

| Loại Index | Cấu trúc & điểm mạnh | Khi nào dùng trong DE | Bẫy thường gặp |
| --- | --- | --- | --- |
| **B-tree** *(mặc định)* | Cây cân bằng giữ khóa có thứ tự; hỗ trợ `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, `ORDER BY`, `LIKE 'abc%'` | Khóa chính, khóa ngoại, lọc khoảng thời gian, `updated_at` cho extract | Không dùng hiệu quả cho `LIKE '%abc'` hay biểu thức bọc cột như `WHERE DATE(ts) = ...` |
| **Hash** | Băm khóa; chỉ hỗ trợ so sánh `=` | Lookup exact match cực lớn khi không cần sort/range | Không dùng cho range (`>`, `BETWEEN`) hay `ORDER BY` |
| **GIN** *(Generalized Inverted Index)* | Đánh chỉ mục các phần tử bên trong giá trị phức hợp | Tìm kiếm full-text, `JSONB`, `ARRAY` (ví dụ tag sản phẩm) | Ghi (`INSERT/UPDATE`) chậm và tốn dung lượng hơn B-tree |
| **BRIN** *(Block Range Index)* | Chỉ lưu `min/max` cho từng khối trang vật lý liên tiếp — cực kỳ nhỏ | Bảng log/time-series append-only **đã sắp xếp vật lý theo thời gian** | Vô dụng nếu dữ liệu bị chèn/sửa lộn xộn làm dải `min/max` chồng chéo |
| **Covering Index (`INCLUDE`)** | Kèm thêm cột không dùng để tìm nhưng dùng để trả kết quả | Hỗ trợ **Index-Only Scan** (không phải nhảy về bảng heap đọc thêm) | Làm index phình to nếu nhét quá nhiều cột rộng |

**Quy tắc thứ tự cột trong Composite Index `(a, b, c)` (Leftmost Prefix):**
- Phục vụ được: `WHERE a = ?`, `WHERE a = ? AND b = ?`, `WHERE a = ? AND b = ? AND c = ?`.
- **Không** tối ưu trực tiếp cho: `WHERE b = ?` hoặc `WHERE c = ?` (trừ skip-scan giới hạn ở vài DB).
- Quy tắc chọn nhanh: đặt cột **equality (`=`)** và có tính chọn lọc phù hợp trước, cột **range (`>`, `BETWEEN`)** đặt cuối.

## Advanced · Partitioning vs Clustering vs Sharding

| Cơ chế | Ý nghĩa thật | Giải quyết vấn đề gì | Ví dụ thực tế |
| --- | --- | --- | --- |
| **Partitioning** *(1 hệ quản trị)* | Chia 1 bảng logic thành nhiều phân vùng vật lý (Range/List/Hash) | Pruning bỏ qua ngày/vùng không cần quét; xóa dữ liệu cũ (`DROP PARTITION`) tức thì | PostgreSQL `PARTITION BY RANGE (order_date)`, BigQuery/Iceberg partition theo ngày |
| **Clustering / Sort Key** | Sắp xếp vật lý dữ liệu *bên trong* partition/bảng | Tăng hiệu quả nén & min/max pruning khi lọc cột cardinality cao (`shop_id`, `user_id`) | BigQuery `CLUSTER BY shop_id`, ClickHouse `ORDER BY (shop_id, event_date)` |
| **Sharding** *(nhiều node/DB)* | Chia dữ liệu ra **nhiều máy chủ/database độc lập** | Vượt trần ghi/RAM/disk của một máy chủ đơn lẻ | Tách DB người dùng theo `tenant_id` / hash `user_id` trên nhiều cluster OLTP |

**Bẫy kinh điển:**
- Partition theo cột quá mịn (`order_id`, `hour` cho bảng nhỏ) → bùng nổ small files/metadata overhead.
- Sharding quá sớm → JOIN xuyên shard cực khó, mất transaction cục bộ, vận hành phức tạp gấp bội.

Đọc tiếp: [PostgreSQL architecture](../../../01_Foundation/02_SQL/manual/05_postgresql_architecture.md) · [Query plan & cardinality](../../../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md) · [Data Lake zones & small files](../../02_Data_Lake/manual/01_zones_layout_and_governance.md).
