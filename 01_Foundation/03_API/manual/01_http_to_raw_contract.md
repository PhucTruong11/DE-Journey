# 01 · HTTP/API contract: lấy đủ dữ liệu và ghi raw có thể replay

Đầu vào: endpoint được cấp quyền, phạm vi cần lấy, source contract và trạng thái đã commit trước đó.
Đầu ra: raw batch hoàn tất có source context, manifest và checkpoint được cập nhật đúng protocol.
HTTP thành công, parse thành công và batch đủ dữ liệu là ba điều kiện cần kiểm tra riêng.

## 1. Đọc source contract trước khi viết request loop

| Cần chốt với nguồn | Ví dụ orders API | Vì sao ảnh hưởng pipeline |
| --- | --- | --- |
| Entity/key/grain | Order của shop nào; key `(shop_id, order_id)` | Một ID có thể chỉ unique trong shop |
| Response shape | Envelope `data`, arrays `items/payments`, `next_cursor` | Envelope không phải một order row |
| Fields/types/units | `amount` string decimal, `currency`, timestamp có offset | Parse float hoặc đoán timezone có thể đổi nghĩa |
| Versions | API version, payload schema version, deprecation policy | Endpoint không đổi tên vẫn có thể đổi fields |
| Change signal | Update sequence/time, delete/tombstone semantics | Chỉ đọc order date sẽ bỏ sửa/refund muộn |
| Pagination/consistency | Cursor sống bao lâu, gắn snapshot nào, ordering | Cursor chưa bảo đảm consistent snapshot |
| Completeness | Expected shops, export parts, cutoff, zero-change signal | Không có rows khác với nguồn chưa trả đủ |
| Quota/permissions | Tenant scopes, page size, quota dùng chung | Đúng schema nhưng thiếu tenant vẫn sai coverage |

OpenAPI mô tả operations, parameters, responses và schema khi dịch vụ cung cấp specification phù hợp.
Lưu phiên bản source contract đã dùng cùng batch; specification không tự chứng minh response thực tế tuân thủ nó.
Nguồn: [OpenAPI Specification](https://spec.openapis.org/oas/latest.html).

## 2. Request/response đi qua những boundary nào?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Contract + fixed request scope"] --> H["HTTP client: auth, params, time budget"]
    H --> R["Status + headers + response bytes"]
    R --> A["Restricted raw archive / source representation"]
    R --> P["Decode + parse envelope"]
    P --> V{"Technical shape + coverage"}
    V -->|đạt| M["Commit raw batch + manifest"]
    V -->|lỗi| Q["Reject/quarantine evidence"]
    M --> S["Advance durable state theo protocol"]
```

Đây là kiến trúc tham chiếu: raw có thể lưu response gốc trước parse hoặc lưu source records sau technical checks.
Nếu archive response chưa đủ/không hợp lệ, metadata phải phân biệt `captured` với `complete/accepted`; consumer không đọc archive dở như batch tốt.
Raw không có nghĩa phải giữ mọi header/token hoặc được bỏ qua quyền truy cập/retention của source.

| HTTP metadata | Đọc để làm gì? |
| --- | --- |
| Method, endpoint, query/body | Xác định thao tác và scope, lưu bản đã loại secrets |
| `Accept`, `Content-Type` | Loại representation yêu cầu/nhận; tên `.json` không thay response contract |
| `Content-Encoding` | Biết content được nén/giải nén thế nào khi xác định bytes/checksum |
| Request ID, export/job ID | Nối request với source logs hoặc đối soát kết quả chưa chắc chắn |
| ETag/Last-Modified khi có | Conditional fetch theo semantics nguồn; không tự là CDC cursor |

Lưu rõ checksum tính trên bytes nào: content đã giải nén bởi client khác wire bytes.
Không hứa phục hồi original response từ một JSON đã decode rồi encode lại.

## 3. Status code chưa thay business/coverage checks

| Response/failure | Cách hiểu trong ingestion | Hành vi tham chiếu |
| --- | --- | --- |
| `200` | Request có response thành công | Kiểm envelope, shape, end condition và coverage |
| `202` | Request được chấp nhận, chưa hoàn thành xử lý | Giữ job ID, đợi terminal result/export complete |
| `204` | Không có content | Không gọi JSON decoder mù; đọc nghĩa empty theo endpoint |
| `304` | Conditional representation không đổi | Dùng state/cache phù hợp, không coi là JSON page rỗng |
| `401`/`403` | Có thể sai/hết hạn credentials hoặc thiếu quyền/policy | Phân loại theo error contract; không retry cấu hình vô hạn |
| `429` hoặc rate-limit signal theo dịch vụ | Vượt quota/throttling | Tạm dừng theo contract, có retry budget |
| `5xx`, connect/read timeout | Có thể lỗi tạm thời hoặc outcome chưa rõ | Xét method/side effect trước khi replay |

Nguồn cho method/status/conditional representation: [HTTP semantics, RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html).
Các hành vi ở cột cuối là lựa chọn thiết kế của pipeline, cần điều chỉnh theo endpoint thực tế.

Ví dụ HTTP 200 có body `{"error": "export_not_ready"}` không phải batch orders hợp lệ theo contract `data: array`.
Một `data: []` đúng shape cũng chưa chứng minh mọi shop đã được xử lý hoặc đây là page cuối.

## 4. Auth, timeout và rate limits phải có giới hạn

API key, bearer token và OAuth là cơ chế theo dịch vụ; OAuth cấp token theo flow phù hợp, không phải mặc định một grant cho mọi nguồn.
Bearer token cần được bảo vệ khi truyền/lưu; dùng connection/secrets mechanism và tránh đưa vào URI/log/raw headers không cần thiết.
Phân biệt token hết hạn với `insufficient_scope`; refresh token không sửa được quyền đọc thiếu tenant.
Nguồn: [Bearer token usage, RFC 6750](https://www.rfc-editor.org/rfc/rfc6750.html).

Connect timeout, read timeout và tổng budget cho operation/run là các giới hạn khác nhau.
Budget cần bao gồm retries, backoff, pagination và source deadlines; một request timeout không giới hạn toàn batch.
Xem [Python HTTP/timeouts](../../01_Python/manual/02_data_io_and_reliability.md).

`Retry-After` có thể biểu diễn thời gian chờ theo HTTP contract; không luôn parse như integer giây cho mọi server.
Mỗi API có quota scope và headers riêng; chẳng hạn GitHub mô tả cả primary/secondary rate limits và cách tạm dừng.
Nguồn: [GitHub REST best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api).

Thiết kế rate limiter theo quota dùng chung giữa workers/tenants nếu nguồn giới hạn theo credential/project.
Tăng worker count không làm quota tăng; retries đồng loạt có thể kéo dài thời gian hoàn thành.
Backoff có jitter, số attempts hữu hạn và log request ID/status/delay giúp xác định thất bại ở đâu.

## 5. Pagination: page token khác durable checkpoint

| Cách phân trang | Đặc điểm | Lỗi cần tính đến |
| --- | --- | --- |
| Offset/page number | Bỏ qua N rows trong tập hiện tại | Insert/delete trước offset làm thiếu hoặc lặp rows |
| Keyset cursor | Đi sau tuple theo ordering đã chốt | Ties, key changes, update/deletes và source consistency |
| Opaque page token | Client gửi lại token nguồn cấp | Có thể hết hạn hoặc chỉ dùng với request/snapshot hiện tại |
| Snapshot/export ID + parts | Đọc các phần của một tập đã chốt, nếu nguồn bảo đảm | Export expiry, missing parts và completeness manifest |

Ví dụ tập ban đầu `A,B,C,D`, page size 2: page đầu `A,B`.
Nếu A bị xóa trước request `offset=2`, tập còn `B,C,D`, page tiếp chỉ có D; C bị bỏ qua.
Thêm dedup chỉ sửa duplicate, không khôi phục C bị thiếu.

Đọc điều kiện kết thúc chính thức: không mặc định `len(page) < requested_size` hoặc page rỗng nghĩa đã hết.
Google AIP-158 là ví dụ contract cho phép page ngắn/rỗng vẫn có next token; token opaque có thể hết hạn và gắn query parameters.
Đây là ví dụ semantics phải đọc theo nguồn, không phải luật mọi API.
Nguồn: [AIP-158: Pagination](https://google.aip.dev/158).

Một extractor cần phát hiện token lặp, giới hạn pages/runtime và giữ request scope ổn định.
Token của page tiếp chưa được trở thành committed checkpoint trước khi dữ liệu tương ứng được sink ghi an toàn.
Token hết hạn giữa chừng cần resume bằng durable change cursor hoặc restart snapshot theo contract rồi dedup; không tự suy token mới.

## 6. Ordering, watermark và snapshot consistency là ba việc riêng

`ORDER BY updated_at, id` giúp phân trang deterministic khi ordering/key semantics phù hợp.
Nó chưa đóng băng dữ liệu: record có thể đổi `updated_at` trong lúc đang đọc.
Chốt upper bound U cho query cũng chưa tự tạo source snapshot nếu endpoint chỉ trả current versions và các records tiếp tục được sửa.
Muốn consistent historical snapshot cần source/export cung cấp bảo đảm đó, hoặc lưu event/change history và reconstruction protocol phù hợp.

Nếu nguồn chỉ có best-effort polling, nêu giới hạn coverage rõ, dùng overlap/reconciliation theo rủi ro, không gọi đó là exactly-once CDC.
Deletes không có trong listing hiện tại cần tombstone/change feed hoặc full-snapshot reconciliation theo contract.
Chi tiết tuple cursor, lookback và late data: [Incremental state và dữ liệu muộn](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 7. Unknown outcome: retry GET và retry tạo export job khác nhau

GET có HTTP safe/idempotent semantics nhưng response có thể đổi theo source; replay ingestion vẫn cần batch/output identity.
POST tạo export job bị timeout có thể đã tạo job bên nguồn: retry mù có thể tạo thêm job và tải lại dữ liệu.
Nếu source hỗ trợ idempotency key, tái sử dụng key cho cùng logical request theo scope/lifetime của dịch vụ; không đổi key ở mỗi attempt.
Nếu không có hỗ trợ đó, dùng job lookup/request reference để reconcile khi khả thi; outcome chưa biết phải được thể hiện trong state.

Stripe là ví dụ API có idempotency contract cụ thể, bao gồm cách lưu/so sánh request và giới hạn giữ key; không suy API khác hoạt động giống vậy.
Nguồn: [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests).

## 8. Nested JSON: giữ đúng các grains trước khi flatten

Ví dụ nhỏ dùng dữ liệu trong bộ nhớ để minh họa shape/grain, không phải ingestion loop hoặc loader production.

```python
import json

payload = json.loads('''{
  "data": [{
    "shop_id": "S1", "order_id": "O1", "currency": "VND",
    "items": [{"line_id": "L1", "amount": "100000"},
              {"line_id": "L2", "amount": "50000"}],
    "payments": [{"payment_id": "P1", "amount": "90000"},
                 {"payment_id": "P2", "amount": "60000"}]
  }],
  "next_cursor": null
}''')

orders = payload["data"]
lines = [(o["shop_id"], o["order_id"], item["line_id"])
         for o in orders for item in o["items"]]
payments = [(o["shop_id"], o["order_id"], payment["payment_id"])
            for o in orders for payment in o["payments"]]
assert len(orders) == 1
assert lines == [("S1", "O1", "L1"), ("S1", "O1", "L2")]
assert payments == [("S1", "O1", "P1"), ("S1", "O1", "P2")]
```

Output logic là 1 order, 2 lines, 2 payments. Explode items và payments cùng nhau sẽ tạo 4 combinations và có thể nhân measures.
Raw response giữ envelope; typed source derivatives tách grains với parent keys và raw reference.
Order-level totals không được lặp rồi SUM qua mọi line/payment combination.
Missing `payments`, explicit `null` và `[]` phải có contract riêng; chúng có thể lần lượt là field không cung cấp, unknown và tập rỗng đã biết.

## 9. Bằng chứng cần bàn giao từ extractor

| Bằng chứng | Dùng để quyết định |
| --- | --- |
| Contract/API version, query scope đã redaction | Batch thực sự yêu cầu nguồn nào/phạm vi nào |
| Page/export/batch IDs và payload references | Replay hoặc tìm đúng input khi retry |
| Schema/format version, counts/checksums đúng scope | Phát hiện shape drift, files hỏng và parts thiếu |
| Start/end source state, cutoff, expected coverage | Chứng minh batch complete hoặc còn gap |
| Commit state và reject/partial reasons | Consumer được đọc dữ liệu nào |

Kết nối tới [case từ ingest đến publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) và [format/schema drift](../../../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md).
Đối chiếu nguồn chính thức ngày **27/10/2026**. Endpoint và metadata trong case là giả định thiết kế để học, không mô tả một API đang được kết nối.
