# 02 · JSON, CSV, Parquet và I/O có giới hạn

Đọc được bytes chưa có nghĩa đọc đúng records; parse được records chưa có nghĩa chúng đúng schema hoặc business. Chương này nối file/API với representation trong Python và raw load.

## 1. Input/output của đường đọc-ghi

| Boundary | Input | Output cần xác nhận |
| --- | --- | --- |
| Read | Path/response + encoding/compression | Bytes hoặc text đúng phạm vi |
| Parse | Bytes/text + format contract | Records/envelope hoặc parse error |
| Validate technical | Records + schema/units | Accepted technical shape hoặc reject có lý do |
| Load raw | Payload/context + batch ID | Committed batch và metadata, không chỉ buffer trong RAM |

Có thể archive nguyên response trước business parsing, hoặc load source records vào raw tables. Phải chốt raw grain và mức bảo toàn: bytes nguyên bản, values hay representation đã normalized kỹ thuật.

## 2. JSON và JSONL

JSON object thường thành `dict`, array thành `list`, `null` thành `None`. Decimal number mặc định đi qua binary float có thể mất exact representation; money ở dạng string vẫn cần parser và range/scale contract.

```python
import json
from decimal import Decimal

record = json.loads('{"amount": 19.90, "coupon": null}', parse_float=Decimal)
assert record["amount"] == Decimal("19.90")
assert record["coupon"] is None
```

Hai assertions đúng. `parse_float` ảnh hưởng numeric literals được decode; không tự parse strings hoặc kiểm tra currency/business rules. JSON serializer thông thường cũng không tự biết encode mọi `Decimal` theo contract.

Một JSON document lớn có thể cần giữ toàn bộ parsed structure. JSONL cho phép tách theo dòng khi mỗi dòng đúng là một complete JSON value; một JSON array nhiều dòng không tự trở thành JSONL.

Decode rồi encode lại có thể đổi whitespace, field order hoặc numeric representation. Nếu cần nguyên response bytes cho audit thì lưu chúng riêng cùng encoding/content context; checksum values-normalized không giống checksum original bytes.

## 3. CSV: text columns cần schema

CSV là format trao đổi, không mang đầy đủ types. Quoting, newline trong field, delimiter, header, null markers và encoding phải được thống nhất. Đếm dòng text chưa chắc bằng số records CSV.

```python
import csv
from io import StringIO

text = 'product_id,amount\n0012,19.90\n'
record = next(csv.DictReader(StringIO(text, newline="")))
assert record == {"product_id": "0012", "amount": "19.90"}
```

Output giữ hai strings, bao gồm leading zero. Với file thật, Python CSV docs khuyến nghị mở file text bằng `newline=""`; chọn encoding từ contract. Cần phát hiện header lặp, field thiếu/thừa hoặc null marker, không chỉ chấp nhận mọi row parser trả ra.

Không infer ID thành int vì toàn bộ sample trông giống số. Lưu source schema/contract version để hiểu khi cột mới hoặc thay đổi delimiter xuất hiện.

## 4. Parquet và kiểu đọc phù hợp

Parquet lưu dữ liệu columnar có schema, thường hữu ích cho scan analytics. Python dùng reader/writer tương thích như PyArrow khi cần đổi format hoặc đọc batches; không phải mọi source cần chuyển sang Parquet ngay trong extractor.

| Cơ chế | Mục đích | Trade-off |
| --- | --- | --- |
| Column projection | Chỉ đọc columns cần | Không đồng nghĩa filter rows đã push xuống mọi reader |
| Row groups | Chia layout trong file | Tác động scan, parallelism và lượng memory decode |
| Batch iteration | Cấp records theo batches | Vẫn có decode buffers/metadata và memory theo column types |
| Compression | Giảm bytes lưu/đọc | Có CPU decode và cần codec tương thích |

`ParquetFile.iter_batches(columns=..., batch_size=...)` là API đọc batches; kiểm tra schema, decimal precision và timestamp semantics khi chuyển format. Đọc một phần columns để phân tích khác với archive raw cần đầy đủ nguồn.

Parquet không tự cung cấp table transactions, source history hoặc catalog. Partition path cũng chưa chứng minh data trong file thuộc đúng partition; cần validation.

## 5. Memory phải được giới hạn xuyên luồng

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    P["One API page / file chunk"] --> D["Decode buffer"]
    D --> R["Python records / Arrow batch"]
    R --> W["Bounded write buffer"]
    W --> C["Sink commit"]
```

Peak memory gần đúng gồm page bytes + parsed objects + transform intermediates + write buffer, nhân với mức concurrency liên quan. Đây là cách suy nghĩ, không phải công thức capacity chính xác cho mọi engine.

Một file nén nhỏ có thể decode thành nhiều RAM; Python objects có overhead ngoài payload bytes. `read()` toàn file, tạo `list()` toàn history hoặc queue không giới hạn có thể phá thiết kế chunked.

Nếu target cần full-data JOIN/sort/group, streaming extractor không tự làm phép tính downstream bounded-memory. Chọn SQL engine/compute phù hợp với workload đó.

## 6. Money và time: parse có rule

| Trường | Rule cần có |
| --- | --- |
| Integer money | Unit/currency, ASCII format nếu contract yêu cầu, range của đích và overflow aggregate |
| Decimal money | Parse từ string/literal đúng cách, finite values, precision/scale, rounding |
| Event timestamp | Offset/timezone hoặc quy tắc nguồn rõ, daylight-saving policy nếu liên quan |
| Business date | Timezone/cutoff dùng để chia kỳ nghiệp vụ |
| Loaded timestamp | Thời điểm pipeline nhận dữ liệu, không thay event/source-update time |

`Decimal("19.90")` giữ decimal input, nhưng không tự áp quy tắc hai chữ số sau dấu phẩy hoặc loại `NaN`. Không dùng float rồi chuyển Decimal để mong khôi phục exact value ban đầu.

Không tự thay invalid amount bằng zero hoặc unknown date bằng ngày chạy job. Hai cách này có thể khiến job xanh nhưng business totals sai và mất khả năng điều tra.

## 7. HTTP: request, response và timeout

Request gồm method, endpoint, parameters, headers/auth và body khi cần. Response có status, headers và payload; validate status trước, rồi envelope/schema/coverage. HTTP 200 vẫn có thể mang error object hoặc dữ liệu chưa đủ.

Với Requests, `timeout=(connect_seconds, read_seconds)` tách connect và read timeout; đó không phải deadline tổng của cả download. Một task cần giới hạn runtime/retry budget riêng phù hợp.

Session có thể tái sử dụng connections. Streaming response cần được tiêu thụ hoặc đóng đúng để giải phóng connection; gọi streaming rồi lại đọc toàn bộ content vẫn có thể giữ payload lớn trong RAM.

Auth qua API key/bearer/OAuth theo source contract. Không log nguyên authorization header, token trong URL hoặc response có PII chỉ để debug.

## 8. Pagination và rate limits

Page number/offset đơn giản nhưng source đang thay đổi có thể làm skip/duplicate. Cursor cần hiểu ordering, lifetime và phạm vi query; opaque next-page token không tự là checkpoint bền vững cho lần chạy hôm sau.

429/rate limits cần đọc headers/contract như `Retry-After` khi có. Bounded backoff và jitter giúp hạn chế tải; tăng concurrency quá mức có thể làm nhiều retries hơn mà throughput không tăng.

HTTP timeout sau write/export-job POST có thể để side effect đã xảy ra. Retry quyết định theo idempotency semantics của thao tác, không chỉ theo exception class.

## 9. File/batch completeness

Một file xuất hiện hoặc một page được tải xong chưa chứng minh toàn batch đủ. Dùng load job result, expected file set, manifest/checksum hoặc complete marker theo protocol của hệ thống.

Raw commit là boundary reader hiểu được. Với nhiều objects, ghi từng file thành công chưa tạo atomic commit cho cả tập; consumer cần rule chọn batch hoàn tất.

## Đủ hiểu khi

- Phân biệt format parsing, technical validation và business transformation.
- Nêu được JSON/CSV/Parquet giữ types gì và có thể làm mất gì khi chuyển đổi.
- Chỉ ra nơi payload phình RAM và cách giới hạn buffers/concurrency.
- Phân biệt request timeout, source completeness và sink commit.

Tiếp: [03 · State và recovery](03_state_and_recovery.md). Nguồn: [JSON](https://docs.python.org/3/library/json.html) · [CSV](https://docs.python.org/3/library/csv.html) · [Decimal](https://docs.python.org/3/library/decimal.html) · [Arrow batch reader](https://arrow.apache.org/docs/python/generated/pyarrow.parquet.ParquetFile.html) · [Requests timeouts](https://requests.readthedocs.io/en/latest/user/advanced/#timeouts).
