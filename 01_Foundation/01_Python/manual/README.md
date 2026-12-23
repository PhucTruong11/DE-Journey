# Python cho Data Engineering · đọc theo 01 → 05

Theo dõi một trang dữ liệu từ lúc nhận đến lúc được xác nhận đã lưu. Khi cần kiểm tra cách parse, xem [Python JSON](https://docs.python.org/3/library/json.html) và [Python CSV](https://docs.python.org/3/library/csv.html), đối chiếu 14/12/2026.

Python nối source với raw, kiểm soát I/O và trạng thái ingestion. Hướng ELT ưu tiên clean/model bằng target compute sau load; Python vẫn cần đủ kiến thức để vận chuyển dữ liệu đúng, giữ ngữ cảnh và phục hồi khi lỗi.

## Thứ tự đọc

| Thứ tự | Tài liệu | Sau phần này cần hiểu |
| --- | --- | --- |
| 01 | [Execution, types và records](01_python_for_elt.md) | Python thực thi lúc nào, record biểu diễn ra sao, function/iterator/context giữ gì trong bộ nhớ |
| 02 | [JSON, CSV, Parquet và I/O](02_data_io_and_reliability.md) | Đọc/ghi đúng contract, giới hạn memory, tiền/thời gian và hành vi HTTP |
| 03 | [State và recovery](03_state_and_recovery.md) | Cursor, ties, commit, idempotency, retry, replay và run metadata |
| 04 | [Case ingestion orders API](04_ingestion_case.md) | Ghép các concept thành API → raw → target SQL, có input/output và failure cases |
| 05 | [Giới hạn tài nguyên và retry](05_bounded_ingestion_and_retries.md) | Bộ nhớ, quota chung, ghi mất phản hồi và xác nhận trang liên tục |
| 06 | [Type Hints, Testing & Concurrency](06_testing_typing_and_concurrency.md) | `dataclass`/`Decimal`, test tách pure/I/O, GIL (`asyncio`/`threading`/`multiprocessing`) |

Đọc theo thứ tự này vì code gọi nguồn chỉ là một phần của ingestion: record semantics quyết định parsing, parsing ảnh hưởng raw contract, còn recovery quyết định dữ liệu có bị mất/trùng khi chạy lại hay không.

## Python đứng ở đâu?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["Source: API / file / DB"] --> P["Python: extract + bounded I/O"]
    P --> R["Raw + load manifest"]
    R --> T["Target SQL: clean + model"]
    P -.-> M["State + run metadata"]
    T --> D["Mart cho focus question"]
```

| Công đoạn | Input | Output cần nhìn thấy |
| --- | --- | --- |
| Extract | Endpoint/path/query + auth + scope | Pages/chunks + source context |
| Load | Payload + batch ID + schema/envelope | Raw đã commit, counts/checksum/manifest |
| Recovery | Sink result + state version | Checkpoint có thể giải thích và replay được |
| Hỗ trợ transform | Yêu cầu xử lý ngoài engine đích | Output typed có contract rõ, không mặc định kéo cả warehouse về RAM |

## Mức kiến thức cần đạt

- Đọc được script theo execution flow, input/output, side effects và exceptions.
- Phân biệt missing, NULL, zero, empty string; giữ key/currency/time semantics.
- Giải thích được toàn bộ đường đi memory, không chỉ nói “có generator”.
- Biết HTTP success khác raw commit, raw commit khác publish dữ liệu đúng.
- Thiết kế được retry/replay theo key/version/commit protocol đã chọn.
- Nối được batch và logic version với số liệu downstream; không cần viết framework ingestion riêng.

Các snippets là minh họa concept, không phải bộ bài code hoặc hướng dẫn triển khai. Thư viện chỉ được giới thiệu ở phần nó phục vụ: standard library, HTTP client, reader/writer format hoặc connector. Không học cả hệ sinh thái cùng lúc.

Liên kết: [API & networking](../../03_API/manual/README.md) · [SQL sau raw load](../../02_SQL/manual/README.md) · [Lộ trình DE](../../../DE_Hub/README.md).
