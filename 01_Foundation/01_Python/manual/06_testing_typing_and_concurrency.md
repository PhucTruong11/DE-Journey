# 06 · Type Hints, Testing (`pytest`) và Concurrency cho Python DE

**Bài toán.** Khi phỏng vấn ở công ty lớn và Global/GCC (như NAB, Grab, Global Fashion Group), DE không chỉ viết script chạy tạm — họ kiểm **khả năng viết code dễ test, an toàn kiểu và xử lý song song đúng bản chất I/O-bound vs CPU-bound**. Bài này nối tiếp [05 · Bounded ingestion & retries](05_bounded_ingestion_and_retries.md).

## Core · Type Hints & Data Contracts trong Python

Type hints không tự chặn lỗi ở runtime, nhưng giúp đọc contract nhanh, bắt bug sớm qua IDE/`mypy` và tách rõ cấu trúc record ngay ở cửa vào.

- Dùng `@dataclass(frozen=True, slots=True)` cho record/event bất biến (ít tốn RAM hơn `dict` khi tạo nhiều object nhỏ).
- **Nhắc lại quan trọng:** dùng `Decimal` hoặc integer (xu/VND) cho tiền, **không** dùng `float`.
- Phân biệt *static typing* (nhờ type hints/linter) với *runtime validation* (kiểm giá trị thật từ JSON/API bằng hàm check hoặc Pydantic/contract tại trust boundary).

## Core · Kiểm thử code DE (tư duy `pytest`)

Đừng test pipeline bằng cách gọi API thật hoặc cắm vào DB production. Hãy tách **logic thuần (pure transform)** khỏi **I/O (HTTP/DB/file)**:

- **Pure function test (nhanh, deterministic):** đầu vào là danh sách dict nhỏ có đầy đủ edge case (`NULL`, `0`, `""`, bản trùng, bản `ver` cũ đến muộn, tiền tệ lạ).
- **Parametrized test (`@pytest.mark.parametrize`):** chạy một logic kiểm thử qua 5–10 phản ví dụ mà không lặp code.
- **Mock/Fake ở biên I/O:** test hành vi retry `429/500`, timeout, hết hạn token mà không cần mạng.

Ví dụ chạy độc lập bằng **stdlib Python 3.10+** (khi vào dự án dùng `pytest` thì bỏ class `TestCase`, thay bằng `def test_...` + `@pytest.mark.parametrize`):

```python
from dataclasses import dataclass
from decimal import Decimal
import unittest


@dataclass(frozen=True, slots=True)
class OrderEvent:
    order_id: str
    version: int
    amount_vnd: int


def parse_order(raw: dict) -> OrderEvent:
    order_id = str(raw.get("order_id") or "").strip()
    if not order_id:
        raise ValueError("missing order_id")
    if raw.get("currency") != "VND":
        raise ValueError(f"unsupported currency: {raw.get('currency')}")
    ver = int(raw["version"])
    amt = int(Decimal(str(raw["amount"])))
    if amt < 0:
        raise ValueError("negative amount")
    return OrderEvent(order_id=order_id, version=ver, amount_vnd=amt)


class TestParseOrder(unittest.TestCase):
    def test_valid_zero_amount(self):
        ev = parse_order({"order_id": "O1", "version": 1, "amount": "0", "currency": "VND"})
        self.assertEqual(ev, OrderEvent("O1", 1, 0))

    def test_rejects_bad_currency_and_negative(self):
        cases = [
            {"order_id": "O2", "version": 1, "amount": "100", "currency": "USD"},
            {"order_id": "O3", "version": 1, "amount": "-5", "currency": "VND"},
            {"order_id": "",   "version": 1, "amount": "10", "currency": "VND"},
        ]
        for row in cases:
            with self.assertRaises(ValueError):
                parse_order(row)


suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestParseOrder)
result = unittest.TextTestRunner(verbosity=0).run(suite)
assert result.wasSuccessful()
```

## Advanced · Concurrency trong Python DE (`threading` vs `asyncio` vs `multiprocessing` & GIL)

Trong CPython tiêu chuẩn, **GIL (Global Interpreter Lock)** chỉ cho phép **1 thread chạy Python bytecode tại một thời điểm**. Hiểu đúng điểm này giúp bạn chọn đúng công cụ:

| Loại tác vụ DE | Nghẽn ở đâu | Công cụ Python phù hợp | Vì sao |
| --- | --- | --- | --- |
| **Gọi 1.000 API HTTP / chờ query DB / tải file S3** | **I/O-bound** (chờ mạng/đĩa) | `asyncio` + semaphore **hoặc** `ThreadPoolExecutor` | Khi chờ I/O, GIL được nhả ra — nhiều request chạy chồng thời gian |
| **Parse JSON cực lớn, nén gzip, hash CPU nặng** | **CPU-bound** | `multiprocessing` / `ProcessPoolExecutor` *(hoặc DuckDB/Polars/Spark)* | Mỗi process có GIL riêng để tận dụng nhiều core CPU |
| **Cần tải dữ liệu 50 GB/ngày để JOIN/aggregate** | Cả RAM lẫn CPU | **Không tự song song bằng Python thuần** — đẩy xuống SQL/DuckDB/Polars/Spark | Engine cột viết bằng C++/Rust vectorized nhanh hơn Python gấp nhiều chục lần |

**Mẫu `ThreadPoolExecutor` có kiểm soát số luồng tối đa (tránh đánh sập API nguồn):**

```python
from concurrent.futures import ThreadPoolExecutor


def fetch_page(page: int) -> tuple[int, int]:
    """Giả lập đọc 1 trang API (thay bằng HTTP client có timeout + retry)."""
    return (page, page * 10)


with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(fetch_page, [1, 2, 3, 4, 5]))

assert results == [(1, 10), (2, 20), (3, 30), (4, 40), (5, 50)]
```

**3 bẫy concurrency khi phỏng vấn:**
1. **Không giới hạn concurrency:** bắn 500 request song song gặp ngay `429 Too Many Requests` hoặc làm sập DB nguồn → luôn giới hạn `max_workers` / `asyncio.Semaphore`.
2. **Thread-safety khi ghi chung `dict`/`file`:** không cho nhiều worker append thẳng cùng 1 file CSV/JSON — thu kết quả qua return value/queue hoặc ghi riêng từng file `part-<worker>.jsonl` rồi commit qua manifest.
3. **Dùng `multiprocessing` cho tác vụ I/O nhỏ:** chi phí khởi tạo process & pickle dữ liệu giữa các process làm code **chậm hơn cả chạy tuần tự**.

Đọc tiếp: [05 · Bounded ingestion & retries](05_bounded_ingestion_and_retries.md) · [16 · 8 DSA patterns cho DE](../../../09_DE_Interview/16_dsa_patterns_for_de.md).
