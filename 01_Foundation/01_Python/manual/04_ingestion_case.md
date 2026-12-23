# 04 · Đọc một case orders API → raw → target SQL

Case này ghép kiến thức Python thành một system flow có phạm vi, hợp đồng và failure boundaries. Đây là tài liệu thiết kế có số liệu minh họa, không phải project code hoặc một pipeline đã triển khai.

## 1. Focus question trước Python

**Câu hỏi:** Net sales theo ngày đặt đơn và channel là bao nhiêu tại `as_of`, và số ngày cũ thay đổi ra sao khi refund tới muộn?

Team Sales dùng kết quả để chọn ngày/kênh cần điều tra; Finance xác nhận metric. Python cần lấy đủ input phục vụ câu hỏi đó, không chọn fields chỉ vì endpoint đang trả sẵn hoặc bỏ raw để ra chart nhanh.

| Metric rule minh họa | Quyết định đã chọn |
| --- | --- |
| Sales trước refund | Tổng line amount sau giảm giá của đơn completed, chỉ VND |
| Refund | Successful refund gắn về line và ngày đơn gốc |
| Net sales | Sales trước refund − refund, không VAT/phí ship |
| As-of | Chỉ dùng source versions đã được nhận trước mốc yêu cầu |
| Payment | Measure riêng, không JOIN thô để nhân sales |

Định nghĩa này cần business duyệt trong dự án thật. Source chỉ có state hiện tại mà không có history thì không thể tự suy ra mọi historical as-of; raw lưu từ lúc ingestion bắt đầu chỉ bảo toàn phần lịch sử pipeline đã quan sát.

## 2. Source contract cho extractor

Giả định mỗi request nằm trong một shop; `order_id` unique trong shop. Orders có nested `items`; refunds có endpoint riêng. Khi line/status đổi, source phải cập nhật change marker của order theo contract.

| Trường/quy tắc | Python cần biết |
| --- | --- |
| `shop_id`, `order_id`, `line_id` | Scope identity, nested grain và nguyên tắc join |
| `updated_at` / source sequence | Marker bắt thay đổi, độ phân giải, ordering và tie rules |
| `items`, `next_cursor` | Envelope và điều kiện pagination kết thúc |
| `order_date`, timezone | Ngày nghiệp vụ; không dùng thay update marker |
| Rate limit / token expiry | Retry budget và cách refresh/restart scope |
| Delete / cancellation | Event/tombstone/status nào cần xử lý |

Nếu nguồn không hỗ trợ những bảo đảm này, phải đổi thiết kế extract/reconciliation; không thêm một `while` loop rồi mặc định mọi change đã được lấy.

## 3. System flow và nơi Python chạy

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    Q["Question + metric + grain"] --> C["Config + source contract"]
    C --> E["Python worker<br/>Auth + pages + envelope validation"]
    E --> R["Raw sink<br/>Payload + manifest + load result"]
    R --> S["Target SQL<br/>Typed staging + source state"]
    S --> F["Facts: lines + refunds riêng"]
    F --> M["Day/channel mart + quality gate"]
    M --> I["Insight memo / serving query"]
    E -.-> CP["Ingestion checkpoint"]
    R -.-> MD["Run / dataset / source metadata"]
    M -.-> MD
```

Python lo I/O/control. Cleaning/modeling chính được thực hiện sau load trong target SQL của kiến trúc này. Nếu thực tế parse/clean bằng Python đọc lại raw, phải ghi rõ compute path đó và chi phí chuyển data.

## 4. Một response mang nhiều grains

```python
response = {
    "items": [{"order_id": "O101", "items": [{"line_id": "L1", "amount": "100000"}]}],
    "next_cursor": "page-2",
}
assert len(response["items"]) == 1
assert response["items"][0]["items"][0]["amount"] == "100000"
```

Hai assertions đúng; đây chỉ là một phần payload minh họa. `items` ngoài là orders của page, `items` trong là order lines. Đếm JSON objects ở sai cấp sẽ sai row counts/grain.

Raw **file/page** grain có thể là một HTTP response; raw **record table** grain có thể là một order version. Cả hai đều hợp lý nếu có contract, nhưng không được gọi số raw pages là số orders hoặc gọi một order nested là một line.

## 5. Input/output qua từng boundary

| Stage | Input | Output / metadata |
| --- | --- | --- |
| Resolve scope | Committed checkpoint + shop + upper bound | Extract interval/query identity |
| Request | Scope + cursor + credentials | Response/status/headers/source request ID |
| Validate envelope | Response | Items/next cursor đúng shape hoặc failure |
| Raw load | Payload + page/batch identity | Committed objects/rows + checksum/counts |
| State commit | Load result + prior state version | Checkpoint advance theo protocol |
| Target clean | Raw versions + schema contract | Typed records, rejects có lý do, current state |
| Model | Eligible lines/refunds | Line → order → day/channel aggregates |
| Publish | Models + quality evidence | Serving release + as-of/logic/metric versions |

Envelope validation kiểm tra payload có thể dùng như response đúng contract. Nó không tự cắt status/currency/records theo business trước raw; những thay đổi ấy cần lưu rule và lý do rõ.

## 6. Raw load nên lưu gì?

Payload đi kèm source/shop, request scope, loaded-at, batch/page identity, schema/envelope version, source marker và load status. Raw phải có retention/quyền truy cập phù hợp, không mặc định giữ PII vô hạn.

Giữ original bytes nếu audit yêu cầu, hoặc source values theo representation đã thống nhất. Decode/encode JSON và đổi sang Parquet là các lựa chọn khác nhau về bảo toàn; manifest ghi rõ format/schema/checksum semantics.

Một batch có nhiều pages cần biết tập pages nào đã đủ. Reader chỉ nhận batch theo manifest/load ledger hợp lệ; không glob mọi file vừa xuất hiện trong path và gọi đó là raw snapshot hoàn chỉnh.

## 7. Checkpoint và failure cases

| Tình huống | Hành vi cần giải thích được |
| --- | --- |
| Page 2 timeout, page 1 đã raw commit | Retry/resume cùng scope; page 1 không bị ghi trùng như data mới |
| Raw commit thành công, response mất | Query load/batch result hoặc retry theo stable identity |
| Crash sau raw nhưng trước state | Đọc lại từ checkpoint cũ vẫn bảo toàn identity/version |
| Cursor hết hạn | Restart/fallback theo source contract; kiểm soát overlap và dedup |
| Một shop chưa đủ pages | Completeness gate chặn batch đó, không báo full dataset mới |
| SQL clean lỗi amount `80k` | Giữ raw và reject context; không tự CAST thành 80/0 rồi publish |
| Refund muộn của đơn cũ | Extract từ refund/update source, tính lại affected order/day theo contract |

Page cursor và change checkpoint có thể khác định dạng/lifetime. State chỉ được advance khi raw protocol cho phép; SQL/model failure sau đó có thể replay từ raw đã commit.

## 8. Số liệu downstream phải bảo toàn

Dữ liệu giả lập đầy đủ cho phần tính metric gồm O101 có hai lines 100.000đ + 50.000đ, O102 bán 80.000đ, O103 bán 100.000đ. Refund thành công ban đầu là 20.000đ cho một line của O101 và 10.000đ cho O103.

| Mốc | Sales trước refund | Refund | Net sales |
| --- | --- | --- | --- |
| Đã nhận initial input | 330.000đ | 30.000đ | 300.000đ |
| Nhận thêm refund 5.000đ của O101 | 330.000đ | 35.000đ | 295.000đ |

Refund endpoint có nhiều transactions cho một line. SQL phải tổng hợp refund về line rồi JOIN; items và payments tổng hợp riêng nếu cần đối chiếu theo order. Python nhận đúng JSON không thể tự bảo đảm model SQL giữ đúng cardinality.

Rerun cùng raw/input và cùng metric/logic version phải giữ các totals tương ứng. Backfill với logic mới có thể cố ý thay kết quả, nhưng phải ghi version và business decision thay vì coi đó là retry tương đương.

## 9. Vai trò của config, logs và dependencies

Config ghi source/destination, shop scope, page/batch size, format, concurrency và retry budget. Secrets cung cấp riêng; raw context/logs không copy nguyên credential headers hoặc URL nhạy cảm.

Run metadata nối `run_id → batch/input IDs → extractor version → target model/release IDs`. Row counts phải rõ pages/orders/lines và accepted/rejected; một số “13 rows” không có grain không giúp đối soát.

Dependency/runtime version cần tái tạo được tại worker; scheduler có package không chứng minh worker/container có cùng package hoặc filesystem. Connection/client context phải được đóng đúng khi success/fail.

## 10. Trade-offs cần nói được

- Full snapshot dễ đối soát khi nguồn nhỏ, nhưng tốn source I/O; incremental giảm phần đọc nhưng tăng state/delete/late-update complexity.
- Raw JSON dễ giữ source envelope; typed Parquet thuận tiện scan nhưng cần schema và quyết định bảo toàn khác.
- Page nhỏ giảm memory từng request nhưng tăng round trips; concurrency tăng throughput tới giới hạn nguồn/sink và retry budget.
- Tự viết extractor cho API đơn giản giúp hiểu protocol; connector trưởng thành hữu ích khi có nhiều semantics, nhưng vẫn phải kiểm tra state/raw contract của nó.

## Đủ hiểu khi

- Trình bày được từng process/storage và grain trên đường source → raw → target SQL.
- Nêu được checkpoint xác nhận gì, failure nào cần replay và output nào consumer còn đọc được.
- Giải thích được vì sao late refund đổi ngày cũ mà không đồng nghĩa doanh thu mới hôm nay giảm.
- Phân biệt expected business totals với request/job status, cùng các giới hạn nguồn chưa chứng minh được.

## Đối chiếu lần phát lại với hợp đồng nguồn

Giả sử trang 1 có hai line, trang 2 có một line. Lần thử thứ nhất ghi trang 1 rồi mất kết nối. Lần thứ hai nhận lại trang 1 cùng checksum và nhận được trang 2. Ledger có thể ghi ba lần giao nhưng manifest của lô chỉ chọn hai trang. Kết quả phải có ba line duy nhất. Nếu checksum trang 1 thay đổi dù nguồn hứa snapshot cố định, chặn commit, giữ cả hai dấu vết và yêu cầu snapshot nhất quán. Lỗi này không thể xử lý bằng cách giữ trang đến cuối cùng.

Tham khảo 14/12/2026 theo [Python JSON](https://docs.python.org/3/library/json.html) và [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html). Chính sách checksum thuộc hợp đồng ví dụ.

Quay lại [mục lục Python](README.md) · Tiếp [SQL cho DE](../../02_SQL/manual/README.md) · [API contract](../../03_API/manual/README.md).

[So với cách dùng connector và kiểm xóa](../../03_API/manual/03_connector_selection.md) · [Đối soát theo từng khóa](../../../05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md).
