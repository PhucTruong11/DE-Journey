# Data lake: nơi giữ dữ liệu, không phải compute engine

**Vai trò trong DE:** tổ chức dữ liệu trên storage để có thể tìm, kiểm soát quyền, xử lý và đọc lại. Lake có thể chứa raw lẫn dữ liệu đã chuẩn hóa; không chỉ là nơi đổ files không có contract.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Files/payload từ ingestion + schema/source context | Lưu objects, tổ chức layout, xác nhận batch hoàn tất, quản lý quyền/retention | Dataset có địa chỉ, manifest/metadata, input version và điều kiện đọc rõ |

## Các thành phần cần phân biệt

| Thành phần | Làm gì? | Không tự làm gì? |
| --- | --- | --- |
| Object storage | Giữ objects; cung cấp đọc/ghi/quyền/lifecycle | Chạy SQL hoặc áp business rules |
| File format | Biểu diễn records/types trong CSV, JSON, Parquet | Công bố transaction cho cả dataset |
| Compute | Đọc files, clean, JOIN, aggregate và ghi output | Bảo đảm source đủ hoặc metric đúng nếu logic sai |
| Metadata/contract | Mô tả schema, grain, owner, source batch và cách sử dụng | Thay payload hoặc cơ chế xử lý |

[Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html) là ví dụ object storage; cloud khác có dịch vụ tương ứng. Chi phí tổng còn gồm compute, requests, transfer, retention và vận hành; không mặc định lake luôn rẻ hơn mọi warehouse.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["DB / API / files"] --> L["Extract + loader"]
    L --> R["Raw objects + manifest"]
    R --> C["Compute: clean / model"]
    C --> D["Curated data"] --> Q["Query / serving"]
    G["Metadata, access, retention"] -.-> R
    G -.-> D
```

## Case: giữ input để tính lại báo cáo sales

Loader nhận CSV ngày và API refund, ghi từng batch raw kèm source/entity, extract scope, checksum/schema và thời điểm load. Reader chỉ dùng batch đã hoàn tất; compute tạo clean tables và sales mart. Khi logic refund đổi, đọc lại các batch trong retention để tính lại phạm vi bị ảnh hưởng, thay vì gọi “latest” từ nguồn rồi mong tái tạo đúng báo cáo cũ.

## Quyết định kiến trúc cần nắm

- **Raw fidelity:** giữ payload hay representation đã normalize; ghi rõ thay đổi trước load và quyền lưu dữ liệu đó.
- **Batch visibility:** một object ghi xong không chứng minh cả batch nhiều objects đã đủ. Reader cần manifest/complete signal hoặc table commit thích hợp.
- **Layout:** source/entity/batch và partition phục vụ access/replay; không partition chỉ vì có sẵn cột ngày.
- **Replay:** input version, schema, extract scope và logic version phải xác định.
- **Lifecycle:** định nghĩa retention, recovery và xử lý PII. Raw cùng máy với compute chưa phải backup độc lập.
- **ELT boundary:** có thể load raw thẳng vào warehouse; lake trước warehouse là lựa chọn, không phải stage bắt buộc.

Schema-on-read nghĩa là cấu trúc có thể áp khi đọc; không loại bỏ quản lý schema, quality hoặc compatibility lúc tiếp nhận.

## Khi nào đã hiểu?

Bạn chỉ đúng nơi giữ bytes, nơi chạy SQL, cách xác định tập files được phép đọc và cách truy từ output về input. Bạn phân biệt lake có ownership/contract với một thư mục files không ai chịu trách nhiệm.

Đọc tiếp: [01 · Zones, layout, partitioning và tránh Data Swamp](01_zones_layout_and_governance.md), [Lakehouse](../../04_Data_Lakehouse/manual/README.md), [Warehouse ELT](../../03_Data_Warehouse/manual/README.md). Nguồn công nghệ đối chiếu ngày **26/10/2026**.
