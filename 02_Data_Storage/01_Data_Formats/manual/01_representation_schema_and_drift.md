# 01 · Bytes, parsed records, typed data và schema drift

Đầu vào: response/file nguồn cùng format contract, schema/version và metadata về source scope.
Đầu ra: representation đọc lại được, accepted/rejected records có truy vết và typed derivatives đủ an toàn để model.
Chọn format phải trả lời được giữ nguyên thông tin gì, chuyển đổi gì và consumer kiểm chứng bằng cách nào.

## 1. Các lớp biểu diễn dữ liệu không giống nhau

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    B["Bytes + encoding/compression"] --> P["Parse theo JSON/CSV/Parquet contract"]
    P --> R["Source records + raw lineage"]
    R --> S["Schema/type validation"]
    S -->|đạt| T["Typed source derivatives"]
    S -->|không đạt| Q["Quarantine + reason + source reference"]
    T --> C["Canonical clean/state models"] --> M["Business facts/dimensions/marts"]
```

| Lớp | Ví dụ | Chưa bảo đảm |
| --- | --- | --- |
| Original bytes | File CSV/response body được giữ theo retention policy | Parse được hoặc dữ liệu đúng |
| Parsed values | JSON object hoặc CSV strings theo header | Types, units hoặc completeness |
| Typed source data | `amount` decimal, `event_ts` có semantics rõ | Grain/key/business metric đã chuẩn |
| Canonical clean/state | IDs/status/currency/time mapping, version selection | Mọi business question đã được model |
| Business model | Fact order-line, fact payment, daily sales | Consumer tự hiểu mọi population/time basis |

Raw có thể giữ original bytes hoặc source representation đã parse, tùy architecture.
Nếu raw chỉ giữ typed columns thì cần nhận thức các thông tin đã mất: whitespace, numeric lexical form, missing-vs-null hoặc unsupported fields.
Lưu raw reference, schema/logic version và reason codes giúp replay sau khi sửa parser/mapping; không tự ghi đè raw cũ để “fix schema”.

## 2. JSON và JSON Lines giữ được gì?

JSON có object/array/string/number/boolean/null; object field order không nên là contract định danh cột.
Missing field khác field có giá trị `null`; số `0`, chuỗi rỗng và array rỗng cũng không cùng nghĩa.
JSON không có native date/timestamp/currency type, nên chuỗi trông giống ngày vẫn cần source semantics.
Nguồn: [JSON specification, RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html).

| Tình huống | Rủi ro | Policy cần có |
| --- | --- | --- |
| `"id": "0012"` | Infer thành integer làm mất leading zero | ID giữ string theo contract |
| `"amount": 19.90` | Binary float có thể không biểu diễn exact decimal | Decoder/decimal policy và currency/scale |
| Duplicate object key | Parser có thể giữ giá trị cuối, che dữ liệu mâu thuẫn | Strict detection/quarantine nếu contract cấm |
| `NaN`/`Infinity` ngoài JSON chuẩn | Một số parser vẫn chấp nhận | Chọn strictness, finite-value check |
| Nested arrays | Flatten sai làm Cartesian multiplication | Tách child grains và giữ parent keys |
| Large document | Parse toàn object phình RAM | Page/chunk/streaming parser có giới hạn |

Python `json` cung cấp `parse_float`, `parse_constant` và `object_pairs_hook` để kiểm soát các hành vi liên quan; không mặc định `loads()` là schema validator.
Nguồn: [Python JSON decoder](https://docs.python.org/3/library/json.html).

JSONL cần mỗi dòng là một complete JSON value theo contract; một JSON array pretty-print nhiều dòng không phải JSONL.
Nếu nguồn hứa object-per-line, validate top-level object; delimiter dòng chỉ tạo record boundary, không tạo business grain.
Nếu chuyển JSON array thành JSONL, ghi transform version và source pointer cho từng record; checksum mới khác original bytes.

## 3. CSV: schema nằm trong contract, không nằm ở phần đuôi file

| Thuộc tính contract | Ví dụ quyết định | Lỗi có thể xảy ra |
| --- | --- | --- |
| Encoding/BOM | UTF-8, UTF-8 BOM hoặc encoding được nguồn công bố | Mojibake, field đầu có BOM lạ |
| Delimiter/quote/escape | Dấu phẩy, quote `"`, quoted delimiters/newlines | `split(',')` phá fields |
| Header | Tên cột unique, required/optional, alias theo version | Duplicate/missing header hoặc bind theo vị trí sai |
| NULL marker | Chẳng hạn `\N` là NULL, `""` là empty string theo contract | Null/empty bị gộp không thể đảo ngược |
| Numeric/date locale | `19.90`, `1.234,50`, `01/02/2026` | Đoán decimal/tháng-ngày sai |
| Record width | Đúng số fields so với header | Dict mapping có thể che fields thiếu/thừa |

CSV quoted field có thể chứa newline, nên số dòng text khác số records; Python CSV docs khuyến nghị `newline=""` khi mở file.
Nguồn: [Python CSV](https://docs.python.org/3/library/csv.html).

Inference chỉ nhìn sample có thể suy ID thành số hoặc suy cột toàn null thành kiểu không phù hợp.
PyArrow cho phép `column_types`/null/encoding options; incremental reader infer từ block đầu rồi giữ types, nên dữ liệu sau có thể conflict.
Kể cả ID được đặt trong dấu quote cũng không tự ngăn mọi engine infer numeric type.
Nguồn: [Arrow CSV conversion/incremental reading](https://arrow.apache.org/docs/python/csv.html).

## 4. Ví dụ: đổi thứ tự cột có header khác tráo giá trị

Ví dụ nhỏ dùng standard library, kiểm tra strict header/record width và map theo tên cột.
Nó chỉ minh họa technical shape; chưa validate decimal/time hoặc tạo loader production.

```python
import csv
from io import StringIO


def read_products(text: str):
    """Yield named fields after strict checks for this example contract."""
    reader = csv.reader(StringIO(text, newline=""))
    header = next(reader, None)
    expected = {"sku", "amount", "currency"}
    if header is None or len(header) != len(set(header)):
        raise ValueError("missing_or_duplicate_header")
    if set(header) != expected:
        raise ValueError("unexpected_header")
    for fields in reader:
        if len(fields) != len(header):
            raise ValueError("record_width_mismatch")
        yield dict(zip(header, fields))


a = list(read_products("sku,amount,currency\n0012,19.90,USD\n"))
b = list(read_products("currency,sku,amount\nUSD,0012,19.90\n"))
assert a == b == [{"sku": "0012", "amount": "19.90", "currency": "USD"}]
for invalid in ("sku,sku,currency\n0012,19.90,USD\n",
                "sku,amount,currency\n0012,19.90,USD,extra\n"):
    try:
        list(read_products(invalid))
    except ValueError:
        pass
    else:
        raise AssertionError("invalid source shape was accepted")
```

Hai files có cùng fields nhưng thứ tự header khác vẫn map đúng vì contract của case cho phép reorder.
Nếu header vẫn `sku,amount,currency` nhưng source tráo values của sku/amount, map theo tên không sửa được.
Nếu cả hai values đều là numeric-looking strings hợp lệ, parser không có đủ bằng chứng đoán đúng; cần source/version mapping, domain/reconciliation evidence rồi hold nếu mơ hồ.
Không tự swap cột chỉ để cast hết lỗi; dữ liệu parse được vẫn có thể sai nghĩa.

## 5. Parquet: có schema ở file, chưa có canonical table contract

Parquet lưu physical types cùng logical annotations cho các kiểu như string/decimal/timestamp.
Decimal cần precision/scale; timestamp cần hiểu unit và UTC-adjusted/local semantics theo writer/reader.
Không mặc định mọi timestamp Parquet tự mang tên timezone nghiệp vụ gốc hoặc tự chuyển đúng business date.
Nguồn: [Parquet logical types](https://parquet.apache.org/docs/file-format/types/logicaltypes/).

| Thành phần | Vai trò | Ranh giới |
| --- | --- | --- |
| File schema/footer | Mô tả types/layout/metadata của file | Không kiểm metric correctness |
| Row group/column chunk | Layout phục vụ đọc cột và scan | Không bằng business partition |
| Directory partitions | Giúp prune file theo layout | Path ngày25 chưa chứng minh rows thuộc ngày25 |
| Reader dataset schema | Cách engine hiểu tập files | Phải xử lý drift giữa nhiều file |
| Catalog/table format | Có thể quản schema/snapshots/transactions theo sản phẩm | Không tự có chỉ vì file đuôi `.parquet` |

PyArrow hỗ trợ đọc metadata/schema hoặc truyền schema khi đọc dataset; truyền target schema vẫn cần policy chuyển đổi và kiểm lỗi.
Projection/batch reads có thể giảm dữ liệu cần giải mã; không biến mọi JOIN/sort thành bounded-memory.
Nguồn: [Arrow read_schema](https://arrow.apache.org/docs/python/generated/pyarrow.parquet.read_schema.html), [read_table](https://arrow.apache.org/docs/python/generated/pyarrow.parquet.read_table.html).

Một thư mục có file A `amount: decimal(12,2)` và file B `amount: string` không được coi là an toàn vì từng file đọc riêng được.
Schema merging của Spark phục vụ các schemas tương thích, có cấu hình/chi phí; bật `mergeSchema` không quyết định string nào là tiền hay cách xử lý type conflict.
Nguồn: [Spark Parquet schema merging](https://spark.apache.org/docs/latest/sql-data-sources-parquet.html).

## 6. Drift cần phân loại trước khi chọn cách xử lý

| Thay đổi quan sát | Cách phân loại | Policy tham chiếu |
| --- | --- | --- |
| Thêm optional field chưa dùng | Có thể additive | Giữ raw, ghi schema mới, kiểm consumers rồi accept theo policy |
| Required field mất/rename | Breaking hoặc mapping mới | Hold affected scope, xác nhận contract/version |
| Integer money → decimal string | Representation/type change | Versioned parser; check currency/unit/scale, không cast mù |
| Int64 → float64 | Có thể mất exact large ID/money | Không mặc định là widening an toàn |
| Timestamp có offset → không offset | Time semantics thay đổi | Nguồn phải xác định timezone; ambiguous thì reject/hold |
| Cùng field đổi từ object sang array | Shape/grain change | Thiết kế lại mapping; không flatten tùy tiện |
| Enum xuất hiện giá trị mới | Domain change | Giữ raw và explicit unknown policy; không gộp thành trạng thái cũ |
| Cột reorder | Layout change, có thể không breaking | Map theo field names nếu contract cho phép |
| Values tráo cột/units đổi không báo | Semantic drift | Domain + reconciliation, xác nhận nguồn; không đoán sửa |

Đây là policy thiết kế, không phải danh sách thay đổi luôn được tự động chấp nhận.
Schema check nhìn thấy type/shape; unit đổi từ cents sang major currency có thể giữ nguyên type nhưng làm totals lệch100 lần.
Data type hợp lệ và business domain hợp lệ đều cần checks trước publication.

## 7. Khi input files/types không đồng nhất thì flow xử lý ra sao?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    F["Enumerate committed batch files"] --> I["Inspect schema + source/contract version"]
    I --> C{"Có mapping hợp lệ tới target schema?"}
    C -->|có| P["Parse/cast theo version + error capture"]
    C -->|không hoặc mơ hồ| H["Hold scope + quarantine evidence"]
    P --> V["Validate domain + keys + counts"]
    V --> T["Write typed candidate + reject ledger"]
    T --> G{"Coverage/quality gate"}
    G -->|đạt| M["Clean/state/model downstream"]
    G -->|không| H
```

Tách source versions trước nếu schemas xung đột; convert từng nhóm bằng rules đã chấp nhận rồi mới union schema chuẩn.
Ghi raw reference, field, original value khi được phép, error code, parser version và affected batch/key.
Nếu cho phép partial acceptance, cần đo rejected population và ảnh hưởng metric; không drop rejects im lặng rồi gọi output complete.
Giữ typed output riêng khỏi raw cho phép sửa parser và replay đúng source scope; metadata phải cho biết output nào thay thế output nào.

## 8. Format/schema decisions cần bàn giao cho bước modeling

| Bàn giao | Ví dụ |
| --- | --- |
| Target types/units | Order ID string, VND integer hoặc decimal theo contract |
| Null/missing semantics | Unknown payment list khác confirmed empty list |
| Time basis | Source updated time, loaded time, event time và timezone |
| Grain/parent linkage | Order→lines và order→payments là hai child grains |
| Error/coverage evidence | Counts parsed/accepted/rejected, source scope, policy partial |
| Schema/logic lineage | Raw manifest, schema version, parser version, candidate ID |

Đọc tiếp: [API contract](../../../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [SQL clean/modeling](../../../01_Foundation/02_SQL/manual/README.md), [incremental/late data](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) và [case ingest→publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md).
Nguồn chính thức đối chiếu ngày **27/10/2026**. Examples trong chương dùng contract giả định được nêu rõ; không suy cách mọi source/engine xử lý NULL hoặc schema evolution giống nhau.
