# 01 · So sánh Data Warehouse, Data Lake và Data Lakehouse

**Bài toán.** Khi thiết kế hệ thống hoặc trả lời phỏng vấn DE, câu hỏi kinh điển luôn là: *“Khác nhau giữa Data Warehouse, Data Lake và Lakehouse là gì? Bao giờ nên dùng cái nào?”* Bài này hệ thống hóa sự khác biệt kiến trúc, cách Medallion Architecture và các table format (Iceberg, Delta Lake, Hudi) kết nối hai thế giới, bổ sung cho [tổng quan Lakehouse](README.md).

## Core · so sánh trực diện 3 kiến trúc

| Tiêu chí | Data Warehouse | Data Lake | Data Lakehouse |
| --- | --- | --- | --- |
| **Loại dữ liệu chính** | Structured (bảng, cột rõ ràng) | Structured, semi-structured (JSON, Parquet) & unstructured (ảnh, log, audio) | Mọi loại dữ liệu (từ raw files tới bảng phân tích & vector/ML) |
| **Cách quản lý schema** | Schema-on-write (khai báo trước khi nạp) | Schema-on-read (áp cấu trúc khi đọc) | Hỗ trợ cả hai: linh hoạt ở raw, chặt chẽ (schema enforcement/evolution) ở bảng curated/serving |
| **Lưu trữ & định dạng** | Định dạng nội bộ/proprietary của vendor (tích hợp sẵn tối ưu) | Object storage (S3/GCS/ADLS) + file formats mở (Parquet, CSV, JSON) | Object storage + **file format mở (Parquet)** + **open table format (Iceberg/Delta/Hudi)** |
| **ACID & Update/Delete** | Có sẵn, rất mạnh | Không tự có (phải tự quản lý manifest/overwrite partition) | Có transaction ACID, snapshot isolation, `MERGE`/`DELETE`/`UPDATE` trên object storage |
| **Time travel & lịch sử** | Phụ thuộc nền tảng (Snowflake/BigQuery có giới hạn retention) | Tự thiết kế bằng versioning/path | Snapshot metadata tích hợp sẵn (trong phạm vi retention) |
| **Workload phù hợp nhất** | BI, SQL reporting, financial/metric governance | Lưu raw giá rẻ, replay, ETL/Spark lớn, ML/DL dữ liệu phi cấu trúc | Cả BI/SQL lẫn Spark/ML dùng **chung một bản dữ liệu** không cần nhân đôi |
| **Chi phí & độ phức tạp vận hành** | Quản trị gọn hơn (managed), nhưng compute/storage thường đắt hơn ở quy mô rất lớn | Chi phí lưu rẻ, dễ thành Data Swamp nếu thiếu governance | Lưu trữ rẻ + mở, nhưng cần vận hành catalog, compaction, orphan cleanup & compatibility |
| **Ví dụ công nghệ** | BigQuery, Snowflake, Redshift | Amazon S3, GCS, ADLS + Parquet | Databricks (Delta), Apache Iceberg + Lakekeeper + Spark/Trino |

## Core · Lakehouse giải quyết bài toán gì?

Trước đây doanh nghiệp phải vận hành **hai hệ thống song song**: đổ raw vào Data Lake cho ML/Spark, rồi lại ETL một bản sao sang Data Warehouse cho BI — gây trùng lặp dữ liệu, lệch metric và tốn công đồng bộ.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    subgraph OLD["Kiến trúc 2 tầng cũ (nhân đôi dữ liệu)"]
        direction LR
        OL["Data Lake<br/>(ML / Spark)"] -->|"ETL copy"| OW["Data Warehouse<br/>(BI / SQL)"]
    end
    subgraph NEW["Kiến trúc Lakehouse (một nền tảng, nhiều engine)"]
        direction LR
        S["Object Storage<br/>(Parquet files)"] --- T["Open Table Format + Catalog<br/>(Iceberg / Delta / Hudi)"]
        T --> E1["BI / SQL (Trino, DuckDB)"]
        T --> E2["Batch / ML (Spark, Python)"]
        T --> E3["Streaming (Flink)"]
    end
```

Điểm cốt lõi của Lakehouse **không phải là thay Parquet**, mà là đặt thêm một **lớp metadata giao dịch (table format) + catalog** ngay trên Parquet/object storage để mọi engine cùng thấy đúng một snapshot đã commit.

## Core · Medallion Architecture trên Lakehouse

| Lớp | Mục đích | Format/kỹ thuật phổ biến |
| --- | --- | --- |
| **Bronze (Raw)** | Bản sao gần nguyên gốc từ nguồn + `ingested_at`, `batch_id`, `source_file` để audit & replay | Append-only table hoặc raw JSON/Parquet |
| **Silver (Cleaned / Conformed)** | Đã làm sạch, parse kiểu, dedup, xử lý schema drift, kiểm constraint/quality | Table format hỗ trợ `MERGE`/upsert, schema enforcement |
| **Gold (Curated / Business Marts)** | Star Schema (`fct_*`, `dim_*`) hoặc OBT tổng hợp theo câu hỏi kinh doanh, sẵn sàng cho BI/ML | Aggregated tables, metric contracts, quality gate trước publish |

Lưu ý: Medallion phân tầng **mức độ sạch/hoàn thiện**; còn **Star Schema / SCD** là cách mô hình hóa **nghiệp vụ** bên trong Silver/Gold. Xem [Star Schema & OBT](../../03_Data_Warehouse/manual/03_star_snowflake_galaxy_and_obt.md).

## Advanced · so sánh 3 open table format: Iceberg vs Delta Lake vs Hudi

| Tiêu chí | Apache Iceberg | Delta Lake | Apache Hudi |
| --- | --- | --- | --- |
| **Cơ chế theo dõi trạng thái** | Metadata tree (metadata file → manifest list → manifests) | Transaction log tuần tự (`_delta_log` JSON + checkpoint Parquet) | Timeline commits (`.hoodie/` + index) |
| **Điểm mạnh nổi bật** | Multi-engine rất rộng, hidden partitioning & partition evolution mượt | Tích hợp sâu với hệ sinh thái Spark & Databricks, Unity Catalog | Upsert/CDC record-level tốc độ cao (Copy-on-Write & Merge-on-Read) |
| **Khả năng dùng chung engine** | Rất tốt (Spark, Trino, Flink, DuckDB, Snowflake, BigQuery hỗ trợ đọc/ghi theo phiên bản) | Tốt trên Spark/Databricks/DuckDB/Trino (tính năng UniForm hỗ trợ đọc chéo Iceberg) | Phổ biến với Spark/Flink/Trino trong pipeline CDC |
| **Bảo trì bắt buộc** | Compaction, expire snapshots, remove orphan files | `OPTIMIZE` (compaction/clustering), `VACUUM` | Compaction (MoR), cleaning, clustering |

Khi chọn một format thực tế, ưu tiên theo **hệ sinh thái compute hiện tại** của đội ngũ thay vì chỉ so danh sách tính năng lý thuyết. Chi tiết kiến trúc sâu của Iceberg xem tại [Apache Iceberg](../../05_Iceberg/manual/README.md) và [Lakekeeper](../../06_Lakekeeper/manual/README.md).

## Checklist quyết định: khi nào chọn gì?

- **Dùng DuckDB + Parquet / PostgreSQL** khi dữ liệu nhỏ–vừa (dưới vài trăm GB), 1 team nhỏ, chạy batch trên một máy hoặc CI/CD.
- **Dùng Managed Data Warehouse (BigQuery/Snowflake)** khi trọng tâm là BI/SQL, muốn vận hành tối thiểu, cần kiểm soát quyền/chi phí nhanh mà không tự chăm sóc cluster hay compaction.
- **Dùng Data Lake thuần** khi chỉ lưu trữ raw archive, log, file phi cấu trúc để replay/audit với chi phí lưu thấp nhất.
- **Dùng Lakehouse** khi bạn cần **cả ba**: (1) dữ liệu lớn & giữ định dạng mở tránh vendor lock-in, (2) nhiều engine khác nhau cùng đọc/ghi (BI + Spark + ML/Streaming), và (3) có đủ năng lực vận hành catalog, bảo mật và maintenance jobs.

Đọc tiếp: [Apache Iceberg](../../05_Iceberg/manual/README.md) · [Lakekeeper REST catalog](../../06_Lakekeeper/manual/README.md) · [Data Lake zones & Data Swamp](../../02_Data_Lake/manual/01_zones_layout_and_governance.md) · [Chọn tech stack](../../../05_System_Design_And_Ops/manual/06_selecting_a_stack.md).
