# Lakekeeper · Iceberg REST Catalog trong lakehouse

**Vai trò:** dịch vụ triển khai Iceberg REST Catalog API, giúp engine định vị bảng và phối hợp metadata operations/commits theo giao thức. Học sau [Iceberg](../../05_Iceberg/manual/README.md), object storage và khái niệm quyền truy cập.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Engine requests, table identifiers, identity và storage configuration | Catalog lookup/commit, namespaces và access decisions theo cấu hình | Table metadata reference/results cùng auth/storage context được hỗ trợ |

## 1. Ba thứ đi cùng, ba trách nhiệm khác nhau

| Thành phần | Giữ/làm gì? | Không thay cho |
| --- | --- | --- |
| S3/MinIO hoặc compatible object storage | Data files và metadata files theo layout | SQL engine hoặc business metric contract |
| Iceberg | Table format, schema/snapshot/file metadata semantics | Catalog service hoặc compute engine |
| Lakekeeper | REST catalog, namespace/table operations và policy integration | Payload processing, BI hoặc toàn bộ business data catalog |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TB
    E["Spark / Trino / supported client"] -. "REST: load / commit metadata" .-> L["Lakekeeper"]
    L --> P["Catalog persistence backend"]
    L -. "identity / authorization" .-> A["Auth systems theo deployment"]
    L -. "storage access configuration" .-> S["Object storage"]
    E -->|"read / write files"| S
```

Đây là sơ đồ trách nhiệm: data files thường được engine đọc/ghi với object storage; không mặc định mọi bytes đi qua Lakekeeper. REST catalog là giao thức, Lakekeeper là một implementation. [Iceberg REST specification](https://iceberg.apache.org/rest-catalog-spec/).

## 2. Dịch vụ này cần những gì?

Tài liệu Lakekeeper hiện mô tả catalog persistence dựa trên PostgreSQL, warehouse storage và secret storage; các integrations identity/authorization/events tùy deployment. Viết bằng Rust không làm biến mất các dependencies hoặc bảo đảm một mức RAM cố định.

| Concept | Dùng để hiểu gì? |
| --- | --- |
| Server/project/warehouse | Phạm vi tổ chức và cấu hình catalog/storage |
| Namespace/table | Danh tính bảng mà engine lookup |
| Persistence | Catalog state cần được giữ và phục hồi |
| Storage profile/credentials | Engine/catalog được tiếp cận files bằng cơ chế nào |
| Authn/authz | Ai là caller và caller được làm gì |

Không áp tên “warehouse” ở đây thành một compute warehouse hoặc schema SQL giống hệt mọi engine. Đọc [Lakekeeper concepts/architecture](https://docs.lakekeeper.io/docs/latest/concepts/) cho hierarchy và dependencies theo release.

## 3. Flow load và commit một bảng

1. Client gửi identity và table identifier theo REST/catalog configuration.
2. Lakekeeper xử lý lookup và access decision phù hợp deployment.
3. Engine nhận thông tin table metadata/storage cần thiết rồi đọc snapshot/files.
4. Writer tạo data/metadata mới và đề nghị commit với requirements/base state tương ứng.
5. Catalog chấp nhận hoặc từ chối commit; writer phải xử lý conflict/unknown outcome.

Metadata pointer đổi thành công khác việc tất cả business checks đã pass. Catalog không tự biết refund trùng hoặc daily mart thiếu shop. Table commit và data-product publication có thể cần hai gates riêng.

## 4. Quyền catalog khác quyền đọc mọi object

| Boundary | Điều cần thiết kế | Bẫy |
| --- | --- | --- |
| Authentication | Client identity/token đúng và hết hạn có kiểm soát | Token hợp lệ chưa đồng nghĩa được MODIFY |
| Catalog authorization | Namespace/table actions theo configured authorizer | Bật AllowAll không cung cấp enforcement thực tế |
| Object storage | Credentials/network/prefix policy phù hợp | Bỏ qua catalog bằng credentials rộng có thể phá policy |
| Row/column governance | Engine hoặc policy layer có hỗ trợ cần thiết | Không mặc định authorizer Lakekeeper enforce row filters/column masks |

OpenFGA/Cedar và availability/editions có khác biệt; chọn đúng release/deployment thay vì giả mọi mode giống nhau. Nguồn: [Authorization overview](https://docs.lakekeeper.io/docs/latest/authorization/).

## 5. Case: Spark build, Trino đọc cùng sales table

Question: analyst đọc approved daily sales mà không gặp file ghi dở như thế nào?

| Stage | Input → output | Evidence |
| --- | --- | --- |
| Write candidate | Raw/clean scope → candidate data/metadata | Input/code/schema versions và write identity |
| Commit table | Metadata proposal → snapshot/table state | Commit response hoặc reconcile current metadata |
| Reconcile | Candidate → quality outcome | Keys, eligible groups, sales/refund/net totals |
| Publish | Approved versions → serving contract | Release references/as-of rõ cho reader |
| Read | Trino lookup → engine reads files | Query/table versions và consumer freshness |

Spark/Trino phải dùng compatible format/features/catalog/auth configuration. Một REST-compatible client không tự bảo đảm mọi DML, credential-vending hay view feature đều hoạt động trên mọi version. Kiểm [query-engine integrations](https://docs.lakekeeper.io/docs/latest/engines/) và tài liệu engine tương ứng trước triển khai.

Catalog outage, authorization denied, missing object và SQL parse error là bốn loại lỗi khác nhau. Lỗi access phải sửa reader scope/identity; không tự chuyển owner/admin để “query chạy được”.

## 6. Failure và recovery

| Tình huống | Cần xử lý |
| --- | --- |
| Data files có nhưng commit fail | Chưa công bố batch như bảng mới; giữ/dọn files theo retention protocol |
| Commit có thể xong nhưng response timeout | Lookup/reconcile trước retry để tránh duplicate logical effect |
| Hai writers conflict | Refresh metadata, revalidate operation hoặc retry theo engine |
| Catalog persistence mất | Recovery catalog cùng storage/credentials; chỉ còn Parquet files chưa đủ khôi phục mọi state tự động |
| Cleanup/delete nhầm | Giới hạn quyền và bảo vệ snapshot/release references còn dùng |

RPO/RTO, backups và maintenance thuộc deployment design. Catalog không tự là bản backup độc lập cho dữ liệu.

## 7. Không phải upgrade bắt buộc từ Hive Metastore

Lakekeeper là một lựa chọn khi muốn REST catalog, shared engine access và policy integration phù hợp. Hive Metastore/catalog khác vẫn có workloads và deployment constraints riêng; migration cần inventory identifiers, table metadata, permissions và readers/writers.

Một máy học DE không cần chạy Lakekeeper chỉ để hiểu raw/clean/model. Học flow trước; triển khai thêm khi requirements về open tables/catalog rõ và có budget vận hành.

Đủ hiểu khi chỉ được table lookup/commit ở đâu, data payload đi đường nào, ai enforce từng access boundary và recovery cần giữ những thành phần nào. Tiếp: [Trino](../../../04_Data_Processing/05_Trino/manual/README.md), [lakehouse](../../04_Data_Lakehouse/manual/README.md).

Đối chiếu nguồn chính thức **08/12/2026**; repo chưa triển khai Lakekeeper/PostgreSQL/object storage cho case này. Không có số đo RAM hoặc kết quả integration runtime được khẳng định.
