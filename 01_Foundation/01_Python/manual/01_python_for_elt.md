# 01 · Execution, types và records trong Python DE

Python không chỉ “chạy một đoạn code lấy data”. Nó thực thi một chuỗi thao tác có bộ nhớ, tài nguyên và side effects; hiểu các ranh giới đó giúp phân biệt code trả đúng giá trị với pipeline ghi đúng dữ liệu.

## 1. Công đoạn, input và output

| Công đoạn | Input | Output / câu hỏi cần biết |
| --- | --- | --- |
| Khởi động runtime | Module + environment + config | Logic nào chạy ngay, config có hợp lệ không? |
| Extract | Source scope, connection, cursor | Records/pages hoặc lỗi có ngữ cảnh |
| Load | Records + batch context | Raw đã commit hay chỉ mới gửi request? |
| Transform/control | Raw/sink result + contract | Typed output, state hoặc lệnh chạy target compute |

Với ELT, Python thường lo adapter, pagination, serialization và load protocol; SQL/target compute xử lý clean/model sau load. Nếu clean bằng Python sau khi đọc raw, cần gọi đúng đây là transform ở Python host, không phải pushdown SQL.

## 2. Execution: lúc nào code thật sự chạy?

Module được thực thi khi import; các lệnh I/O ở top level có thể chạy trong cả lúc scheduler chỉ muốn đọc cấu hình DAG. Function body chạy khi gọi function, còn generator body chạy khi iterator được tiêu thụ.

Vì vậy đọc code theo ba câu: phần nào khai báo, phần nào thực hiện I/O, và phần nào tạo trạng thái bên ngoài process? Một API request, file write hay checkpoint update là side effect; trả về `dict` trong RAM chưa có nghĩa đã ghi thành công.

`if __name__ == "__main__"` tách entry point khi chạy trực tiếp khỏi lúc module được import. Đây là ranh giới execution, không phải cơ chế orchestration hoặc đảm bảo retry an toàn.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Import / load module"] --> D["Định nghĩa functions"]
    D --> C["Call extractor"]
    C --> N["Consume pages / records"]
    N --> W["Write + confirm sink"]
    W --> S["Commit state theo protocol"]
```

## 3. Records và types

| Type | Dùng cho | Giới hạn / lỗi dễ gặp |
| --- | --- | --- |
| `str` | IDs, codes, timestamp text | ID `0012` đổi thành int sẽ mất leading zero |
| `int` | Counts, tiền đơn vị nhỏ | Python int có thể lớn hơn range của DB đích |
| `dict` | Một object/record | Key/value shape không tự thành schema có kiểm chứng |
| `list` | Page/batch hữu hạn | List toàn bộ lịch sử có thể làm đầy RAM |
| `None` | Giá trị thiếu theo quy ước | Không tự bằng zero, chuỗi rỗng hoặc key vắng |
| `bool` | Flag đã parse theo contract | `bool("false")` là `True`, không phải parser boolean string |

Python cho phép biến trỏ tới object khác type; type hint chỉ mô tả ý định cho người đọc/tooling, không tự validate payload runtime. Boundary nhận dữ liệu cần kiểm tra fields, types, ranges và enum theo contract.

## 4. Missing khác NULL khác zero

Trong source update dạng patch, field vắng có thể mang nghĩa “không thay đổi”; field có `null` có thể mang nghĩa “xóa giá trị”. Trong full snapshot, field vắng lại có thể là vi phạm schema. Phải xác nhận semantics của nguồn trước khi gán defaults.

```python
missing = object()
record = {"refund": None, "discount": 0}
assert record.get("tax", missing) is missing
assert record["refund"] is None
assert record["discount"] == 0
```

Kết quả: cả ba assertions đúng. `record.get("tax")` đơn thuần trả `None`, nên không phân biệt được key vắng với key có NULL. Không dùng `value or 0` để mặc định mọi loại falsey nếu business còn cần phân biệt chúng.

## 5. Function là một contract nhỏ

Function có input, output, lỗi và side effects. Tách “đọc một page”, “validate envelope”, “ghi raw” và “xác nhận state” giúp người đọc thấy boundary; không cần biến mỗi dòng thành một class/framework.

```python
def source_id(record: dict[str, object]) -> str:
    value = record.get("order_id")
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Missing order_id")
    return value

assert source_id({"order_id": "0012"}) == "0012"
```

Output là string `0012`, giữ nguyên identity. Check này chưa chứng minh uniqueness trong shop, grain hay completeness của dataset. Trimming/lowercasing business IDs cần quy tắc riêng; không tự “làm sạch” tất cả strings.

## 6. Mutability và ownership

`dict` và `list` mutable: hai biến có thể cùng tham chiếu một object. Sửa record sau khi đặt vào batch có thể vô tình đổi batch đang chờ ghi.

```python
record = {"status": "new"}
batch = [record]
record["status"] = "paid"
assert batch[0]["status"] == "paid"
```

Output assertion đúng vì đây là cùng object. Quy ước ownership hoặc tạo representation mới giúp tránh sửa raw trước khi archive. `dict.copy()` chỉ là shallow copy; nested lists/dicts vẫn có thể dùng chung tham chiếu.

## 7. Iterators và generators

Iterator cung cấp phần tử khi được yêu cầu. Generator giữ execution state giữa các lần `yield`; nó không tự tải tất cả kết quả ngay lúc tạo.

```python
def identifiers():
    yield "O101"
    yield "O102"

rows = identifiers()
assert next(rows) == "O101"
assert list(rows) == ["O102"]
```

Iterator đã được tiêu thụ tới đâu thì lần đọc sau tiếp từ đó. Nếu một API client đã tải toàn bộ response hoặc downstream gọi `list()` trên toàn bộ iterator, lợi ích memory có thể mất; phải xem cả đường đi.

Memory peak phụ thuộc page đang decode, objects đã tạo, buffer ghi và số tasks đồng thời. Generator không tự cung cấp backpressure cho một producer chạy riêng nếu queue/buffer giữa hai phía vẫn không giới hạn.

## 8. Context và exception

`with` gọi enter/exit của context manager. File context thường đóng file khi ra khỏi block; DB connection context có thể quản lý transaction theo driver. Không được suy ra mọi `with` đều commit, rollback hoặc đóng connection giống nhau.

Exception làm gián đoạn flow bình thường. Chỉ catch ở nơi biết cách xử lý: thêm source/batch context, retry lỗi tạm thời, ghi failed run hoặc chặn publish; không `except: pass` rồi báo thành công.

Nếu generator đọc file bên trong `with`, resource có thể còn mở trong lúc generator đang pause. Consumer dừng sớm cần cơ chế đóng resource rõ; không trả file iterator sau khi chính mình đã đóng file.

## 9. Ranh giới Python và target SQL

| Python thường giữ | Target compute thường giữ |
| --- | --- |
| Auth, HTTP/file protocol | Cast/standardize theo schema |
| Pages/chunks và raw commit | Dedup, current state, JOIN |
| Checkpoint/run metadata | Facts/dimensions/marts/metrics |
| Runtime/config và I/O errors | Business reconciliation/quality gates |

Đây là phân công theo kiến trúc, không phải luật cứng. Chọn compute dựa trên volume, thư viện format, privacy và khả năng đích; ghi rõ dữ liệu di chuyển qua process nào.

## Đủ hiểu khi

- Phân biệt import, function call, iterator consumption và write side effect.
- Giải thích được missing/NULL/zero và mutation ảnh hưởng record ra sao.
- Nhìn được memory ownership, resource lifetime và nơi exception được xử lý.
- Biết input/output nào còn ở RAM và output nào đã commit bền vững.

Tiếp: [02 · I/O và độ tin cậy](02_data_io_and_reliability.md). Nguồn behavior: [Python `with`](https://docs.python.org/3/reference/compound_stmts.html#the-with-statement) · [Python JSON](https://docs.python.org/3/library/json.html).
