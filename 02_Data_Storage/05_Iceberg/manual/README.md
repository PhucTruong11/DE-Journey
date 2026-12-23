# Apache Iceberg · bảng có snapshot trên Data Lake

**Vai trò:** open table format cùng nhóm với Delta Lake và Hudi. Iceberg mô tả cách quản lý trạng thái bảng trên data files; SQL/compute engine thực thi queries và writes. Học sau [Parquet/formats](../../01_Data_Formats/manual/README.md), [lakehouse](../../04_Data_Lakehouse/manual/README.md) và [clean/modeling](../../../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md).

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Typed records, source versions, schema và write scope | Engine ghi files/metadata; catalog hỗ trợ commit theo implementation | Snapshot bảng được commit, schema và lịch sử metadata còn giữ |

## 1. Parquet → table format giải quyết việc gì?

| Parquet thuần | Thêm table management bằng Iceberg |
| --- | --- |
| File mô tả columns/types/layout | Metadata quản schema, partition specs và snapshots |
| Directory listing chưa nói batch đã hoàn tất | Snapshot xác định files thuộc trạng thái bảng đã commit |
| Tự thiết kế replace/updates/history | Engine tích hợp thực hiện table operations theo format/version |
| Nhiều writers dễ đè output nếu protocol yếu | Optimistic commits và conflict validation theo operation |

Iceberg không sửa một ô trực tiếp trong Parquet như spreadsheet; engine có thể rewrite files hoặc dùng delete mechanisms được hỗ trợ. Không phải mọi reader/writer đều hỗ trợ cùng table features. Nguồn: [Iceberg specification](https://iceberg.apache.org/spec/).

## 2. Các thành phần nằm ở đâu?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    W["Spark / Flink / engine writer"] --> D["Data files + delete files khi cần"]
    W --> M["Snapshot metadata / manifests"]
    W -. "commit qua catalog" .-> C["Catalog: table identity / metadata reference"]
    C -. "load table metadata" .-> R["Trino / Spark / reader"]
    M --> R
    D --> R
```

Data/metadata files thường ở object storage; catalog định vị và phối hợp truy cập/commit. Trong format versions phổ biến, snapshot tham chiếu manifest list và manifests để biết các files còn sống; cấu trúc chi tiết thay đổi theo format version. Không quét mọi file trong folder rồi coi đó là một Iceberg snapshot.

Lakekeeper là một lựa chọn REST catalog; Hive/JDBC/Glue và các catalogs khác có deployment semantics riêng. Đọc [Lakekeeper](../../06_Lakekeeper/manual/README.md) sau phần commit này.

## 3. Commit, concurrency và phạm vi ACID

| Boundary | Cần hiểu | Failure/recovery |
| --- | --- | --- |
| Files đã tạo | Chưa chắc đã thuộc table snapshot | Giữ uncommitted files khỏi reader; cleanup theo policy |
| Metadata commit | Công bố table state bằng thao tác atomic theo catalog | Reconcile commit outcome khi response mất |
| Concurrent writers | Cùng base có thể gặp conflict khi một writer commit trước | Refresh/retry/validate lại theo operation, không overwrite mù |
| Nhiều bảng | Từng bảng có thể commit ở các thời điểm khác nhau | Release cross-table cần design riêng |

ACID/table isolation cần nói trong phạm vi operation, engine và catalog hỗ trợ. Atomic table commit không tự bảo đảm source đủ, dedup đúng, metric đúng hoặc toàn pipeline giao dịch cùng lúc. [Reliability/concurrent writes](https://iceberg.apache.org/docs/latest/reliability/).

`*.tmp → os.replace` là pattern local-file trong điều kiện filesystem phù hợp; không tự là multi-file transaction hoặc protocol commit trên S3. Repo này chưa chứng minh đang dùng pattern đó trong một pipeline chạy thật. Chọn Iceberg vì requirements về table state/concurrency/evolution, không chỉ vì có thêm worker.

## 4. Schema/partition evolution và time travel

| Concept | Có ích khi | Giới hạn |
| --- | --- | --- |
| Field IDs | Add/rename/reorder theo identity của field | Rename không tự xác nhận field vẫn cùng unit/business meaning |
| Type evolution | Thay đổi types được format/engine cho phép | Không suy mọi cast hoặc giảm precision là compatible |
| Partition evolution | Đổi layout mới mà không bắt đọc path theo một convention cố định | Layout cũ có thể vẫn còn; maintenance/rewrite là quyết định riêng |
| Time travel | Đọc snapshot lịch sử còn được giữ | Không phải business effective-time history hoặc backup độc lập |

Source đổi `amount` từ VND sang nghìn VND nhưng giữ tên/type vẫn cần contract migration và reconciliation. Table schema đúng không bắt mọi semantic drift. [Schema/partition evolution](https://iceberg.apache.org/docs/latest/evolution/).

## 5. Case: late refund cập nhật daily sales

Question: net sales theo ngày đặt đơn tại as-of đã chốt là bao nhiêu? Grain fact là shop × line; mart là shop × ngày × channel × currency. Raw/source version ordering phải được resolve trước ghi fact.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Committed raw + source versions"] --> C["Clean + deterministic current state"]
    C --> F["Candidate Iceberg fact snapshot"]
    F --> M["Recompute affected old/new daily groups"]
    M --> Q{"Keys / coverage / amounts reconcile"}
    Q --> P["Publish approved table-version references"]
    P --> T["Trino / BI consumer"]
```

O1 có sales150000 VND; refund20000 nhận hôm nay cho đơn cũ làm net130000. Phải cập nhật ngày đơn gốc và giữ các lines khác của order. Iceberg snapshot cung cấp table state đọc được; không tự tìm affected scope hay loại duplicate refund do overlap ingestion. [Case ingest → publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md).

Retry cùng batch phải không nhân business effect. MERGE cần source keys unique/version guards và concurrency policy; append lại cùng records vẫn có thể tạo duplicates trên một bảng Iceberg hợp lệ.

## 6. Maintenance là một phần của kiến trúc

| Việc | Mục tiêu | Rủi ro nếu làm sai |
| --- | --- | --- |
| Rewrite/compact files | Giảm overhead files nhỏ và scan | Tốn compute; cần phối hợp writers/readers |
| Expire snapshots | Kiểm soát metadata/storage growth | Mất time travel/replay scope cần dùng |
| Remove orphan files | Dọn files không được bảng tham chiếu | Xóa nhầm files của write chưa hoàn tất nếu policy quá ngắn |
| Metadata/manifest maintenance | Cải thiện planning và metadata cost | Không tự cải thiện metric correctness |

Retention cần tính cả long-running queries, repair window và release references. Chỉ xóa qua quy trình phù hợp; không dọn object prefix theo tuổi file rồi giả định an toàn. [Maintenance](https://iceberg.apache.org/docs/latest/maintenance/).

## 7. Khi nào học/dùng, khi nào chưa cần?

Cân nhắc khi nhiều engines cần chia sẻ bảng, có updates/deletes, schema evolution và snapshots trên lake. Local analytics một writer hoặc managed warehouse đủ yêu cầu có thể đơn giản hơn; table format kéo theo catalog, compatibility và maintenance.

Đủ hiểu khi vẽ được writer → files/metadata → catalog commit → reader snapshot, xác định table-level boundary và recovery khi commit outcome chưa rõ. Tiếp: [Lakekeeper](../../06_Lakekeeper/manual/README.md), [Spark/PySpark](../../../04_Data_Processing/02_Spark/manual/README.md), [Trino](../../../04_Data_Processing/05_Trino/manual/README.md).

Đối chiếu nguồn chính thức **08/12/2026**. Đây là nhánh học kiến trúc; chưa chạy Iceberg engine/catalog hoặc chứng minh compatibility của một deployment cụ thể.
