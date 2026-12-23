# Lakehouse: table management trên object storage

**Vai trò:** kết hợp storage dạng files với cơ chế quản lý bảng để engines đọc/ghi theo table semantics. Học sau khi đã phân biệt raw, cleaning, modeling và storage/compute.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Records/files + schema + yêu cầu update/history/concurrency | Engine ghi data files/table metadata; catalog hỗ trợ lookup/commit theo implementation | Snapshot bảng đã commit, có schema và lịch sử trong phạm vi retention |

## Một kiến trúc, các trách nhiệm khác nhau

| Thành phần | Trách nhiệm |
| --- | --- |
| Object storage | Giữ data files và metadata files |
| Parquet | Một định dạng data files có thể được dùng |
| Apache Iceberg | Open table format: cấu trúc bảng, snapshots và metadata liên quan |
| Table catalog | Namespace, tham chiếu metadata và thao tác table theo giao thức/implementation |
| Compute engine | Read/write, clean, model và query với capabilities được hỗ trợ |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Raw/source data"] --> W["Writer engine"]
    W --> F["Data files + table metadata"]
    F --> R["Reader engine"] --> M["Models / serving"]
    C["Table catalog"] -. "lookup / commit" .-> W
    C -. "lookup" .-> R
```

[Iceberg specification](https://iceberg.apache.org/spec/) và [REST Catalog specification](https://iceberg.apache.org/rest-catalog-spec/) mô tả format/giao thức. Iceberg không phải SQL engine; table catalog không đồng nghĩa data catalog nghiệp vụ có glossary/ownership đầy đủ.

## Case: nhiều engine đọc cùng bảng sales

Writer chuẩn hóa raw và ghi candidate table; dữ liệu chỉ được coi là version mới sau commit phù hợp. Reader tra catalog để đọc snapshot đã công bố, thay vì tự quét tất cả files kể cả files chưa commit. Khi thay writer/reader, phải kiểm tra compatibility của table version, deletes, schema và quyền. Không tự suy ra mọi engine đều đọc/ghi cùng tính năng.

[Databricks](../../../04_Data_Processing/04_Databricks/manual/README.md) là một nền tảng có thể dùng trong kiến trúc lakehouse; Delta Lake là một table format khác, còn Parquet là file format. Không coi tên nền tảng, table format và file format là cùng một loại thành phần.

## Các concept cần học

- **Snapshot/commit:** reader đọc trạng thái bảng được công bố; commit khác việc writer vừa tạo xong một data file.
- **Schema evolution:** giữ field identity/compatibility; không coi mọi rename/type change đều được mọi engine hỗ trợ.
- **Updates/deletes:** cơ chế phụ thuộc table version và reader/writer; không có nghĩa sửa trực tiếp một byte trong Parquet.
- **Concurrency:** writers cần commit/conflict handling tương thích. Xác định phạm vi transaction; không suy ra atomicity toàn pipeline.
- **Maintenance:** compaction, snapshot retention và orphan cleanup ảnh hưởng hiệu năng, chi phí, khả năng đọc lịch sử.
- **Time travel:** đọc snapshot cũ trong phạm vi còn giữ; không tự là backup hoặc business effective-time history.

## Chọn và hiểu đủ

Cân nhắc khi cần open tables, nhiều engines hoặc table management trên object storage. Đổi lại cần hiểu catalog, permissions, compatibility và maintenance. Warehouse managed hoặc local engine vẫn phù hợp nhiều nhu cầu.

Bạn hiểu đủ khi giải thích được write được công bố ra sao, reader tìm bảng ở đâu, lỗi catalog/commit khác lỗi SQL thế nào và yêu cầu nào khiến kiến trúc này đáng dùng.

Đọc tiếp: [01 · So sánh Data Warehouse, Data Lake và Lakehouse](01_warehouse_lake_lakehouse_comparison.md), [Apache Iceberg](../../05_Iceberg/manual/README.md), [Warehouse và modeling](../../03_Data_Warehouse/manual/README.md). Nguồn công nghệ đối chiếu ngày **26/10/2026**.
