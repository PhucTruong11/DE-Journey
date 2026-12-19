# Storage và modeling · phân biệt nơi lưu, format và bảng

| Phần | Câu hỏi kiến trúc | Đọc |
| --- | --- | --- |
| JSON/CSV/Parquet | Payload/file biểu diễn dữ liệu thế nào, schema/types và pattern đọc ra sao? | [Formats](01_Data_Formats/manual/README.md) |
| DuckDB | Chọn file theo manifest, đọc cột và công bố release trên laptop | [DuckDB](10_DuckDB/manual/README.md) |
| Data lake / object storage | Raw nằm đâu, metadata/replay/retention/access được giữ thế nào? | [Data Lake](02_Data_Lake/manual/README.md) |
| Warehouse/modeling | Target compute tổ chức facts/dimensions/marts để trả lời question ra sao? | [Warehouse](03_Data_Warehouse/manual/README.md) |
| Lakehouse | Table metadata/commit/catalog kết hợp files và engines thế nào? | [Lakehouse](04_Data_Lakehouse/manual/README.md) |
| Apache Iceberg | Snapshots, schema/partition evolution và table-level commit hoạt động ra sao? | [Iceberg](05_Iceberg/manual/README.md) |
| Lakekeeper | Engine lookup/commit Iceberg qua REST catalog và access boundaries thế nào? | [Lakekeeper](06_Lakekeeper/manual/README.md) |
| BigQuery | Managed analytical warehouse, partitions, incremental và cost controls | [BigQuery](07_BigQuery/manual/README.md) |
| Amazon Redshift | MPP warehouse, COPY/MERGE, Serverless/provisioned và workload | [Redshift](08_Redshift/manual/README.md) |
| ClickHouse | Columnar analytics, MergeTree keys, versions và query-time correctness | [ClickHouse](09_ClickHouse/manual/README.md) |

Storage, file format, table format, catalog và compute là các trách nhiệm khác nhau. [Kiến trúc tham chiếu](../05_System_Design_And_Ops/manual/01_reference_architectures.md) đặt chúng vào cùng flow.

Nhánh lake đọc theo **formats → data lake/lakehouse → Iceberg → Lakekeeper → compatible writer/reader**. Catalog quản commit/table metadata khác [DataHub business data catalog](../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/README.md). Dùng nhánh khi requirement về tables, sharing/concurrency/history đã rõ; không phải nâng cấp bắt buộc từ Parquet. Bổ sung nhóm Iceberg/Lakekeeper **08/12/2026**; nguồn và giới hạn phiên bản ở từng manual.

**Case nâng cao.** [Zones, layout & tránh Data Swamp](02_Data_Lake/manual/01_zones_layout_and_governance.md) · [Star Schema, Snowflake, Galaxy & OBT](03_Data_Warehouse/manual/03_star_snowflake_galaxy_and_obt.md) · [Warehouse vs Lake vs Lakehouse](04_Data_Lakehouse/manual/01_warehouse_lake_lakehouse_comparison.md) · [Dùng chung dimension và phân bổ qua bridge](03_Data_Warehouse/manual/02_shared_dimensions_and_history.md) · [Bản xuất sự kiện GA4 trên BigQuery](07_BigQuery/manual/01_event_export.md) · [Lộ trình](../DE_Hub/README.md).
