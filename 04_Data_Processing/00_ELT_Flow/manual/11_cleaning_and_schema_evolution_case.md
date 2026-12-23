# 11 · Case: raw strings → canonical data → schema migration có kiểm chứng

Đọc sau [04 · Clean/standardize](04_clean_standardize.md) và [09 · Incremental/state](09_incremental_state_and_late_data.md). Case nối với [10 · Ingest → publish](10_ingest_to_publish_case.md), tập trung vào **nghĩa của fields và những lỗi CAST không tự phát hiện**. Dữ liệu là fixture minh họa, không yêu cầu tạo project.

## 1. Chốt contract trước khi clean

Câu hỏi: sales theo ngày nghiệp vụ có thể dùng để đối soát không? Source là export order lines, mỗi business key `(shop_id, line_id)` có source version; raw giữ từng lần nhận và original payload. Case này mọi rows cùng shop S1, version 1; status/eligibility và references hợp lệ được giả định riêng để tập trung cleaning.

| Field v1 | Raw contract | Canonical/output |
| --- | --- | --- |
| `customer_id` | String đúng 4 ASCII digits; không trim/đoán padding ID | String `0012`, giữ leading zeros |
| `customer_name` | Display name; cho phép NFC và collapse whitespace | Display text; search key nếu cần là cột khác |
| `amount_vnd` | Decimal text không separators/exponent; giá trị nguyên VND, không âm, tối đa 999999999999 | Integer/BIGINT trong range, không round |
| `order_date` | String chính xác `YYYY-MM-DD`, ngày lịch hợp lệ | DATE |
| `ordered_at` | ISO timestamp có seconds và `Z`/offset `±HH:MM`, tối đa 6 fractional digits | Aware UTC instant; giữ original raw offset để truy vết |
| Business day | Fixed UTC+07 trong fixture, cutoff midnight | Phải bằng `order_date`; không dùng ngày load |

Tất cả fields trên là required trong fixture v1. Chuỗi amount `100000.00` hợp lệ vì giá trị là integer VND; `100000.50` không hợp lệ. Với currency/scale khác phải có contract khác, không tự lấy policy VND áp cho USD.

## 2. Raw batch B17: mỗi lỗi vẫn giữ được original value

Base payload của r01: line L001, customer `0012`, name `"  Cafe\u0301   An  "`, amount `"100000.00"`, date `"2026-10-20"`, instant `"2026-10-19T17:30:00Z"`. Escape `\u0301` biểu diễn combining acute accent; raw giữ giá trị nhận được, không ghi đè bằng tên đã normalize.

Mỗi dòng dưới là một raw record; các fields không nêu giống base. `raw_row_id` là lineage của lần nhận, không tham gia so sánh business payload khi xác định exact retry.

| Raw row | Khác base | Kết quả theo contract |
| --- | --- | --- |
| r01 | Không đổi | Accepted candidate L001 |
| r02 | Line L002, customer `0013`, amount `"0"` | Accepted candidate L002, zero thật |
| r03 | Cùng business key/version và cùng payload với r01 | Exact retry suppressed, giữ lineage |
| r04 | Line L004, amount `"1,200"` | `amount_vnd / MONEY_FORMAT` |
| r05 | Line L005, date `"03/04/2026"` | `order_date / DATE_FORMAT`; không đoán DD/MM |
| r06 | Line L006, instant `"2026-10-20T00:30:00"` | `ordered_at / TIMESTAMP_FORMAT_OR_ZONE` |
| r07 | Line L007, customer `"12"` | `customer_id / ID_FORMAT`; không tự thêm `00` |
| r08 | Line L008, amount `"NaN"` | `amount_vnd / MONEY_NON_FINITE` |
| r09 | Line L009, date `"2026-02-30"` | `order_date / DATE_VALUE` |
| r10 | Line L010, amount `"100000.50"` | `amount_vnd / MONEY_FRACTION_FORBIDDEN` |

Raw ở đây complete về việc đã nhận đủ file B17; **clean candidate chưa complete cho sales** vì nhiều required fields không đạt. Nếu mới đọc được 1/2 file hoặc chưa biết total source scope, còn thiếu cả ingestion completeness trước bước này.

## 3. String normalization và presence không được gộp tùy ý

Ví dụ Python tự chứa, chỉ minh họa policy display-name và cách phân biệt field presence; không dùng display name làm business key:

```python
import unicodedata


def presence(payload: dict, field: str) -> str:
    if field not in payload:
        return "missing"
    value = payload[field]
    if value is None:
        return "null"
    if isinstance(value, str) and not value:
        return "empty_string"
    return "present"


raw_name = "  Cafe\u0301   An  "
canonical_name = " ".join(unicodedata.normalize("NFC", raw_name).split())
assert canonical_name == "Café An"
assert raw_name != canonical_name
assert presence({}, "amount") == "missing"
assert presence({"amount": None}, "amount") == "null"
assert presence({"amount": ""}, "amount") == "empty_string"
assert presence({"amount": 0}, "amount") == "present"
assert presence({"amount": "null"}, "amount") == "present"
```

`"null"` là present text ở bước inspection, chưa có nghĩa field amount hợp lệ. Required blank chỉ có spaces cũng cần rule lỗi/normalization riêng. Missing trong patch có thể là “không cập nhật field”; explicit null có thể là “xóa giá trị”. Full snapshot lại có nghĩa khác. Không dùng một lệnh fillna/COALESCE để che cả các trường hợp đó.

Tên `Café An` và `café an` có thể cần một search key casefold, nhưng tên hiển thị vẫn giữ case theo policy. NFKC, bỏ dấu hoặc gộp mọi whitespace có thể mất distinctions; không áp cùng rule lên IDs, passwords, free text hay địa chỉ nhiều dòng. [Unicode normalization](https://docs.python.org/3/library/unicodedata.html).

## 4. Strict typed parsing: reject thay vì đoán hoặc cast mất thông tin

Ví dụ Python tự chứa dưới áp dụng **sau presence/type checks**: input của các parser là strings theo v1. Không chuyển số JSON float thành string rồi giả định đã khôi phục precision ban đầu. Code không đọc files, gọi API hoặc publish dữ liệu.

```python
import re
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation

ISO_DAY = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
ISO_INSTANT = re.compile(
    r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}"
    r"(?:\.[0-9]{1,6})?(?:Z|(?:[+-])(?:[01][0-9]|2[0-3]):[0-5][0-9])"
)
BUSINESS_TZ = timezone(timedelta(hours=7))


def parse_customer_id(value: str) -> str:
    if not re.fullmatch(r"[0-9]{4}", value):
        raise ValueError("ID_FORMAT")
    return value


def parse_vnd(value: str) -> int:
    if len(value) > 32:
        raise ValueError("MONEY_FORMAT")
    try:
        amount = Decimal(value)
    except InvalidOperation as exc:
        raise ValueError("MONEY_FORMAT") from exc
    if not amount.is_finite():
        raise ValueError("MONEY_NON_FINITE")
    if not re.fullmatch(r"-?[0-9]+(?:\.[0-9]+)?", value):
        raise ValueError("MONEY_FORMAT")
    if not Decimal(0) <= amount <= Decimal(999999999999):
        raise ValueError("MONEY_RANGE")
    if amount != amount.to_integral_value():
        raise ValueError("MONEY_FRACTION_FORBIDDEN")
    return int(amount)


def parse_day(value: str) -> date:
    if not ISO_DAY.fullmatch(value):
        raise ValueError("DATE_FORMAT")
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError("DATE_VALUE") from exc


def parse_instant(value: str) -> datetime:
    if not ISO_INSTANT.fullmatch(value):
        raise ValueError("TIMESTAMP_FORMAT_OR_ZONE")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("TIMESTAMP_VALUE") from exc
    return parsed.astimezone(timezone.utc)


assert parse_customer_id("0012") == "0012"
assert parse_vnd("100000.00") == 100000
assert parse_vnd("0") == 0
instant = parse_instant("2026-10-19T17:30:00Z")
assert instant.astimezone(BUSINESS_TZ).date() == parse_day("2026-10-20")

bad_inputs = [
    (parse_vnd, "1,200", "MONEY_FORMAT"),
    (parse_vnd, "NaN", "MONEY_NON_FINITE"),
    (parse_vnd, "Infinity", "MONEY_NON_FINITE"),
    (parse_vnd, "100000.50", "MONEY_FRACTION_FORBIDDEN"),
    (parse_vnd, "1e3", "MONEY_FORMAT"),
    (parse_vnd, "-1", "MONEY_RANGE"),
    (parse_vnd, "1000000000000", "MONEY_RANGE"),
    (parse_day, "03/04/2026", "DATE_FORMAT"),
    (parse_day, "2026-02-30", "DATE_VALUE"),
    (parse_customer_id, "12", "ID_FORMAT"),
    (parse_instant, "2026-10-20T00:30:00", "TIMESTAMP_FORMAT_OR_ZONE"),
    (parse_instant, "2026-10-20T00:30:00+01:99", "TIMESTAMP_FORMAT_OR_ZONE"),
]
for parser, value, expected_error in bad_inputs:
    try:
        parser(value)
    except ValueError as exc:
        assert str(exc) == expected_error
    else:
        raise AssertionError((value, "unexpectedly accepted"))
```

Regex giới hạn representation, parser kiểm giá trị lịch/số; cả hai cần thiết. `fromisoformat` hỗ trợ nhiều forms hơn contract này nên không dùng khả năng parse rộng làm lý do tự chấp nhận mọi input. Case chỉ có fixed UTC+07; khi cần named timezones có DST, thêm zone và ambiguity/nonexistent-time policy phù hợp. Date-only không đủ tạo event instant có bằng chứng. [datetime](https://docs.python.org/3/library/datetime.html), [Decimal](https://docs.python.org/3/library/decimal.html).

## 5. Candidate, quarantine và kiểm đếm

Canonical candidate sau parse/dedup có:

| Line | Customer ID | Name | Amount VND | Order date | Ordered at UTC |
| --- | --- | --- | --- | --- | --- |
| L001 | `0012` | Café An | 100000 | 2026-10-20 | 2026-10-19 17:30:00+00:00 |
| L002 | `0013` | Café An | 0 | 2026-10-20 | 2026-10-19 17:30:00+00:00 |

Trùng tên không làm hai customer keys thành một. Hai rows này cộng được 100000 VND **trong accepted subset**, chưa phải tổng sales toàn B17/ngày 20. Không có trusted amount của mọi rejected rows để chứng minh tổng ngày.

Một field error record có thể chứa:

```json
{
  "raw_batch_id": "B17",
  "raw_row_id": "r04",
  "source_schema_version": "orders_export.v1",
  "normalization_version": "clean.orders.v1",
  "field_path": "amount_vnd",
  "present": true,
  "original_value": "1,200",
  "error_code": "MONEY_FORMAT",
  "business_key": ["S1", "L004"],
  "source_version": 1,
  "disposition": "quarantined"
}
```

Một row có thể có nhiều field errors; đếm **rows bị reject**, không cộng số errors thành số rows. Trường nhạy cảm có thể lưu raw reference thay vì duplicate original value trong logs; giữ access/retention tương ứng.

Ledger fixture: **10 raw rows = 2 accepted candidate + 1 exact retry suppressed + 7 quarantined + 0 conflicts**. Đây là row grain trước current-state/aggregate; không cộng nhiều source versions thành nhiều current entities. Failed critical fields làm gate hold toàn candidate B17 trong policy này; serving tiếp tục dùng release trước với freshness thật.

Nếu L001 version 2 mới tới với `amount_vnd="?"`, còn version 1 hợp lệ: parse rejects phải giữ liên hệ `(S1,L001,v2)` để state resolver biết có latest version bị lỗi. Không bỏ v2 rồi chọn v1 và gọi v1 là latest complete. Hold affected scope hoặc áp explicit as-of/stale-state policy; [09 · State và late data](09_incremental_state_and_late_data.md).

## 6. Swap/cột đổi nghĩa: file đọc được vẫn có thể sai

### CSV đổi thứ tự cột, hai timestamps đều hợp lệ

Ví dụ Python tự chứa cho thấy by-name mapping đúng header v2, trong khi loader bỏ qua header và giữ vị trí v1 sẽ đảo hai ngày:

```python
import csv
from io import StringIO

csv_v2 = (
    "line_id,shipped_at,ordered_at\n"
    "L1,2026-10-22T10:00:00+07:00,2026-10-20T09:00:00+07:00\n"
)
by_name = next(csv.DictReader(StringIO(csv_v2)))
rows = list(csv.reader(StringIO(csv_v2)))
wrong_positional = dict(zip(("line_id", "ordered_at", "shipped_at"), rows[1]))
assert by_name["ordered_at"] == "2026-10-20T09:00:00+07:00"
assert wrong_positional["ordered_at"] == "2026-10-22T10:00:00+07:00"
```

Cả timestamps đều cast thành công. Contract của case shipped-order yêu cầu ordered_at không sau shipped_at nên có thể bắt lỗi này. By-name chỉ giúp khi header đúng: nếu exporter giữ header cũ nhưng swap **values**, cần semantic checks/source reconciliation. Validate header uniqueness, required names, row widths và collision sau mapping trước DictReader/modeling; không mặc định parser đã bảo vệ hết.

### Parquet schema hợp lệ nhưng amounts bị swap

| Theo source đúng | File lỗi nhưng vẫn đúng types |
| --- | --- |
| `gross_vnd DECIMAL(12,0) = 100000` | `gross_vnd DECIMAL(12,0) = 90000` |
| `net_vnd DECIMAL(12,0) = 90000` | `net_vnd DECIMAL(12,0) = 100000` |

Case chốt discount không âm, không bonus/tax/fee, net = gross − discount. Lỗi có thể lộ qua net > gross hoặc reconciliation với discount độc lập. Parquet decimal precision/scale và file schema không đổi; schema fingerprint đơn thuần không bắt được. Nếu swap vẫn tình cờ thỏa mọi invariants, cần source change control/independent totals/sample reconciliation; không có một cast/type check bảo đảm phát hiện mọi semantic change. [Parquet logical types](https://parquet.apache.org/docs/file-format/types/logicaltypes/).

## 7. Source v2: compatible với ai, và đổi gì ở canonical model?

| Source change | Đánh giá | Mapping/migration |
| --- | --- | --- |
| Thêm optional `customer_note` | Có thể compatible với reader cho phép extras; không tự compatible mọi consumer | Khai báo optional, giữ unknown fields theo policy, kiểm explicit projections |
| Đổi thứ tự CSV, header giữ nghĩa đúng | Có thể compatible với validated by-name reader | Kiểm tên/duplicates/row width; positional reader phải nâng cấp |
| Rename `amount_vnd` thành `line_amount` | Breaking với v1 reader | Field map theo source schema version, không đoán mọi cột có chữ amount |
| `order_date` DATE → string | Physical change; format/null/meaning có thể đổi | Parser/version rõ; canonical DATE nếu parse/domain hợp lệ |
| `order_date` → `ordered_at` timestamp | Đổi mức thông tin/time basis, không chỉ rename | Chốt timezone/cutoff, derive business date có evidence; không invent instant cho raw date-only cũ |
| `amount` đổi VND → nghìn VND, tên/type giữ nguyên | Semantic breaking change | Unit metadata/version + conversion chính xác + range/reconciliation |
| Số nguyên → float hoặc decimal giảm precision/scale | Có thể mất tiền/identity trước khi DE nhận | Không CAST ngược để tuyên bố đã khôi phục; giữ evidence và sửa nguồn/migration |

Với v2 đã **xác nhận** unit là nghìn VND, raw `"100"` map thành 100000 VND. V1 raw `"100"` vẫn là 100 VND. Không chọn multiplier theo magnitude hoặc schema auto-inference. Cùng canonical field name chỉ hợp lệ nếu output unit/meaning thật sự giữ contract.

## 8. Migration và quarantine reprocess

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Raw v1 / v2 giữ nguyên + source version"] --> A["Parser/map đã version theo nguồn"]
    A --> O["Candidate canonical vNext"]
    B["Baseline release + input scope tương ứng"] --> C["Compare keys / coverage / errors / totals"]
    O --> C
    C --> G["Backfill affected scope + reconcile + gate"]
    G -->|pass| P["Publish versioned release / switch reference"]
    G -->|fail| H["Hold; giữ release trước và evidence"]
```

1. Xác định contract/owner và change classification, ngày bắt đầu/source versions chịu tác động; giữ physical schema và semantic version riêng khi cần.
2. Đọc v1/v2 bằng mappings rõ về canonical candidate. Dual-read/compare cần cùng business/input-as-of scope; nếu nguồn đã sửa dữ liệu thì khác output có thể do input, không chỉ do parser.
3. So keys, NULL/reject distributions, money units/totals, ngày nghiệp vụ và source references. Các thay đổi có chủ đích cần expected deltas được giải thích; không ép mọi totals phải giống baseline cũ vốn có lỗi.
4. Tính affected keys/partitions/history và các marts/windows downstream. Backfill từ raw đã giữ khi đủ evidence; nếu raw mất leading zeros/precision trước ingestion, phải nhận nguồn sửa hoặc mapping được xác nhận.
5. Gate candidate rồi publish với version/input context, giữ recovery path theo target architecture. Không thay schema active rồi cho consumer đọc nửa v1/nửa v2 mà gọi là migration hoàn tất.

Sửa cleaning logic không tự đổi raw `orders_export.v1` thành source v2. R04 `"1,200"` chỉ được reprocess thành 1200 khi source owner/contract evidence xác nhận dấu comma là thousands separator trong **đúng export scope**; nếu không, vẫn hold hoặc nhận bản nguồn sửa. Không “thử các parser đến khi parse được”.

Reprocess tạo invocation/normalization version mới, giữ prior errors và lineage; upsert/dedup accepted outputs theo identity/version/input-processing policy để không đếm hai lần. Sau sửa một row, phải kiểm lại scope completeness và model/reconciliation; hết lỗi parser chưa tự cho phép bỏ quality gate. Xem [10 · Ingest → publish](10_ingest_to_publish_case.md).

Nguồn bổ sung: [PostgreSQL date/time parsing](https://www.postgresql.org/docs/current/datatype-datetime.html), [PostgreSQL numeric precision/rounding](https://www.postgresql.org/docs/current/datatype-numeric.html). Đối chiếu **27/10/2026**; examples minh họa semantics, chưa triển khai source/warehouse dịch vụ.