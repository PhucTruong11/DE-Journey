# API & networking cho ingestion DE

Khi đánh giá một nguồn, tách thành công của HTTP khỏi độ phủ của tập dữ liệu. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) mô tả ngữ nghĩa HTTP. Quy tắc cursor, ngày chốt và dấu kết thúc phải lấy từ hợp đồng từng nguồn. Đối chiếu 14/12/2026.

Học API/networking để biết dữ liệu đi từ hệ thống nguồn về raw bằng đường nào, thất bại ở đâu và có thể lấy thiếu/trùng ra sao. Mức cần học là đọc được source contract và thiết kế extractor có giới hạn tải.

## Thứ tự đọc

| Bước | Tài liệu | Kết quả cần nắm |
| --- | --- | --- |
| 1 | Tổng quan trong trang này | API nằm ở đâu trong flow DE, input/output và boundaries |
| 2 | [HTTP/API đến raw](01_http_to_raw_contract.md) | Source contract, auth/version, pages/snapshot, retry/rate limit, nested grains và commit evidence |
| 2b | [Crawling và source collection](02_crawling_and_source_collection.md) | Crawl/scrape nằm trong ingestion; raw captures, observation grain, layout drift và coverage |
| 2c | [Chọn connector](03_connector_selection.md) | Python, dlt, Airbyte, Fivetran theo cách đọc thay đổi, xóa và ghi đích |
| 3 | [Format và schema drift](../../../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) | Bytes → parsed → typed; lỗi types/columns/NULL và compatibility giữa files |
| 4 | [Incremental state và late data](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) | Cursor/watermark, dedup, deletes và recovery của toàn luồng |

## Công đoạn, input và output

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    Q["Source contract + interval"] --> H["HTTP request: auth + params"]
    H --> V["Validate status + envelope + schema"]
    V --> R["Load raw pages + source context"]
    R --> C["Confirm commit + record state"]
    C --> T["Clean/model sau load"]
```

| Input | Output cần bảo toàn |
| --- | --- |
| Endpoint, permissions, time/cursor scope | Nguồn/phạm vi đã yêu cầu và response metadata |
| Pages hoặc records | Raw payload có batch/page IDs, schema context |
| Next cursor / rate-limit headers | Trạng thái để tiếp tục theo protocol, không chỉ số rows |
| HTTP/network failures | Lỗi có thể chẩn đoán và retry policy có giới hạn |

## Concepts cần học

| Concept | Cách dùng trong DE |
| --- | --- |
| DNS / TCP / port / TLS | Phân biệt không tìm được host, không kết nối được, lỗi chứng chỉ và HTTP error |
| HTTP request/response | Method, URL/params, headers, body, status, timeout |
| REST/resource | Hiểu endpoint biểu diễn entity nào; REST không đảm bảo grain, freshness hoặc consistency |
| Authentication / authorization | API key, bearer token, OAuth token flow theo dịch vụ; đủ scope đọc nguồn |
| Pagination | Page number, offset hoặc cursor; next token và điều kiện kết thúc từ contract |
| Rate limit | Quota, 429/Retry-After nếu nguồn cung cấp; bounded backoff/jitter |
| Incremental boundary | updated-at/sequence, tie-break key, overlap, late update và delete policy |

## Cách đọc một lần lấy orders

1. Xác nhận grain, key scope, fields và timestamp để bắt changes.
2. Gửi request có phạm vi thời gian/cursor và page size hợp lý; credentials qua cơ chế bảo mật.
3. Kiểm tra status rồi envelope; HTTP 200 chưa chứng minh đủ dữ liệu hoặc payload hợp lệ.
4. Ghi raw payload + request scope + page/cursor + loaded-at, xác nhận ghi hoàn tất.
5. Lặp theo next cursor; chỉ advance checkpoint theo protocol sink/state và khả năng replay.
6. Đối soát scope/coverage trước khi coi batch đủ để transform/publish.

Offset pagination trên dữ liệu đang thay đổi có thể skip hoặc lặp records. Cursor cũng không tự tạo snapshot nhất quán; cần đọc semantics của nguồn, dedup theo key/version và tính đến overlap khi phù hợp.

## Auth, retries và state

API key và bearer token là credentials, không đưa vào repo, URL log hoặc raw payload không cần thiết. Phân biệt hết hạn token với thiếu quyền; không retry vô hạn lỗi cấu hình.

GET timeout vẫn cần chính sách replay/duplicates của ingestion. Với POST hoặc thao tác tạo export job, retry có thể tạo side effect nếu dịch vụ không có idempotency mechanism phù hợp.

Checkpoint là vị trí pipeline xác nhận đã xử lý theo protocol. Next cursor nhận trong response chưa đồng nghĩa mọi dữ liệu trước cursor đã được sink ghi an toàn; raw và state ở hai hệ thống cần crash-recovery design rõ.

## Đủ hiểu khi

- Truy được luồng request → pages → raw → checkpoint và biết consumer đọc gì.
- Phân biệt auth, network, status, schema và completeness errors.
- Giải thích được cách pagination có thể gây thiếu/trùng khi source thay đổi.
- Biết vì sao rate limit, memory, concurrency và source load phải được giới hạn cùng nhau.

Liên kết: [Python extraction](../../01_Python/manual/01_python_for_elt.md) · [I/O và reliability](../../01_Python/manual/02_data_io_and_reliability.md) · [Lộ trình ELT](../../../DE_Hub/README.md).

Case xuyên suốt: [ingest → clean/state → model → gate → publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md).
Nguồn chính thức và semantics HTTP/API được dẫn tại [chương chi tiết](01_http_to_raw_contract.md), đối chiếu **27/10/2026**.
