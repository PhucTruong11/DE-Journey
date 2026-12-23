# Data formats trong kiến trúc DE

**Vai trò:** xác định dữ liệu được biểu diễn và đọc/ghi thế nào ở source, raw và các lớp phân tích. Format là một phần của data contract; không thay cho storage, SQL engine hay table catalog.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Payload nguồn + schema/đơn vị/thời gian | Parse có kiểm soát, bảo toàn ý nghĩa, chọn encoding/compression phù hợp | Records/files đọc lại được + schema + metadata lỗi/chuyển đổi |

## Thứ tự đọc

| Bước | Tài liệu | Kết quả cần nắm |
| --- | --- | --- |
| 1 | Tổng quan trong trang này | Chọn CSV/JSON/Parquet theo boundary và access pattern |
| 2 | [Representation, schema và drift](01_representation_schema_and_drift.md) | Bytes/parsed/typed/canonical khác nhau; header/NULL/types/time; compatibility giữa source versions/files |
| 3 | [Case từ ingest tới publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) | Format/schema evidence được dùng ra sao trong raw, clean, model và quality gate |

## Ba định dạng cần nắm

| Format | Vị trí thường gặp | Cách dùng trong flow DE | Đánh đổi |
| --- | --- | --- | --- |
| CSV | File trao đổi, export hệ thống | Chốt delimiter/quoting/encoding, schema và NULL trước khi parse | Dễ trao đổi; không tự mang đủ types hoặc quy tắc nghiệp vụ |
| JSON | API, sự kiện, raw payload | Giữ envelope/context, xác định object/array và JSON document hay JSON Lines trước khi flatten | Giữ cấu trúc linh hoạt; missing khác null, nested expansion làm đổi grain |
| Parquet | Raw có typing hoặc dữ liệu phân tích | Engine đọc các cột cần thiết; chọn schema, row groups, compression và layout theo query | Có thể giảm lượng đọc; hiệu quả tùy engine, layout và workload |

[Parquet](https://parquet.apache.org/docs/overview/) là **file format dạng cột**. Một thư mục Parquet chưa tự là transactional table, lakehouse hay business model.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Orders API JSON / CSV export"] --> P["Parse theo source contract"]
    P --> R["Raw representation + batch/schema"]
    R --> E["Engine: clean / model"]
    E --> T["Tables hoặc Parquet cho analytics"]
```

## Case: API orders và file product CSV

API trả một order với mảng items: giữ order key, request/cursor và batch trước khi tách thành line rows. Product CSV cần giữ SKU dạng chuỗi nếu có leading zero. Sau load, chuẩn types/time/unit rồi JOIN theo key đã xác nhận; output Parquet có line grain và schema rõ để SQL/Spark đọc. Format không quyết định business grain thay cho bạn.

## Các quyết định ảnh hưởng tính đúng

- Giữ mã như `0012` dưới dạng chuỗi khi leading zero có ý nghĩa; không suy luận mọi cột trông giống số đều là số.
- Tiền dùng đơn vị nhỏ dạng integer hoặc decimal phù hợp; ghi currency, scale và rounding. Ép kiểu thành công chưa chứng minh giá trị đúng domain.
- Timestamp cần timezone/time basis; metadata file không thay source event time hoặc thời điểm thông tin được nhận.
- Đổi JSON lồng thành nhiều rows cần ghi quan hệ payload → rows và cách đối soát.
- Khi đổi format, phân biệt bảo toàn original bytes với bảo toàn giá trị đã parse; giữ input/context theo yêu cầu replay và quyền lưu.
- File size, partition và compression đi theo access pattern. Nhiều file nhỏ cũng tạo chi phí đọc/list/metadata.

## Khi nào đã hiểu?

Bạn giải thích được vì sao chọn CSV/JSON/Parquet cho một ranh giới; chỉ ra types/schema nằm đâu, mất thông tin nào có thể xảy ra khi chuyển đổi và cách consumer biết batch đã hoàn tất. Không dùng nhãn “nhanh/nhỏ” tuyệt đối để chọn format.

Đọc tiếp: [Data lake](../../02_Data_Lake/manual/README.md), [Lakehouse](../../04_Data_Lakehouse/manual/README.md). Nguồn công nghệ đối chiếu ngày **27/10/2026**.
