# Python ingestion · kiểm soát bộ nhớ, quota và lần thử lại

Một endpoint cho tải theo ngày. Có thể đọc bốn khoảng giờ độc lập nhưng chỉ được gọi 60 lần trong bất kỳ 60 giây nào cho cả tài khoản. Máy chạy chung với công cụ phân tích. Yêu cầu là tải đủ, chạy lại được và không đẩy dữ liệu lỗi qua tầng mô hình.

## 1. Chọn đơn vị song song trước khi tạo worker

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Cố định cutoff và phiên nguồn"] --> B["Lập danh sách khoảng độc lập"]
  B --> C["Bộ cấp lượt gọi chung"]
  C --> D["Worker đọc từng khối nhỏ"]
  D --> E["Hàng đợi hữu hạn"]
  E --> F["Ghi Raw và biên nhận"]
  F --> G["Xác nhận dải liên tục"]
  G --> H["Đối soát trước khi phát hành"]
  D -->|Lỗi tạm thời| C
```

Nếu trang sau cần cursor trả về từ trang trước, phải giữ thứ tự trong chuỗi đó. Chỉ chia theo giờ khi nguồn hỗ trợ khoảng nửa mở ổn định và có cách bù bản ghi cập nhật muộn. Nếu một event có thể đổi từ 09h sang 11h, xét cả hai khoảng và dùng khóa bền để phát hiện di chuyển.

**Ngân sách bộ nhớ minh họa.** Bốn worker mỗi worker giữ tối đa một khối 8 MiB, hàng đợi chứa 6 khối, writer giữ 2 khối. Riêng phần khối đang giữ tối đa 96 MiB nếu 8 MiB là kích thước trong RAM sau giải mã. Nếu 8 MiB đo trên dây và giải mã nở gấp 5, riêng 12 khối đã có thể cần 480 MiB. Cộng thêm vùng nén, bản sao, interpreter và thư viện. Đo đỉnh RSS với dòng dài nhất. Chặn producer khi hàng đợi đầy, giới hạn kích thước sau giải nén và cách ly bản ghi quá lớn. Generator tiết kiệm bộ nhớ chỉ khi phía nhận cũng tiêu thụ từng phần.

## 2. Tách quota khỏi số kết nối

Với giới hạn trên, một lịch bảo thủ là cấp tối đa một lượt mỗi 1,1 giây cho cả nhóm, kể cả retry. Bốn kết nối cho phép chờ song song khi mạng chậm. Nếu mỗi request luôn mất 8 giây thì bốn kết nối chỉ xong khoảng 30 lượt/phút. Thêm kết nối có thể giúp che thời gian chờ nhưng vẫn phải tuân quota chung.

| Phản hồi | Cách xử lý | Khi nào dừng |
| --- | --- | --- |
| 429 | Tôn trọng Retry-After nếu có, lùi lịch dùng chung, thêm độ trễ ngẫu nhiên để tránh mọi worker cùng gửi lại | Không còn thời gian trong ngân sách hoặc hết số lần thử |
| 503 hoặc mạng đứt khi đọc GET | Thử lại yêu cầu đọc an toàn với cùng cutoff và định danh, kiểm lại tính nhất quán của phiên | Cursor mất hiệu lực hoặc nguồn không giữ phiên thì tạo lượt đọc mới có đối soát |
| 401, 403 | Kiểm cấu hình và quyền bằng quy trình được cấp | Dừng khi không có quyền, tránh lặp vô hạn |
| 200 nhưng HTML hoặc schema sai | Giữ bằng chứng an toàn, đối chiếu kiểu nội dung và trường bắt buộc | Chặn giải mã, không ghi nhận là trang rỗng |
| Timeout khi ghi đích | Tra biên nhận và nội dung theo khóa lô | Nếu chưa xác định được kết quả thì giữ trạng thái cần xác minh |

Ví dụ ngân sách 30 giây, tối đa 4 lần tính cả lần đầu. Mỗi lần có tối đa 5 giây tính toàn bộ yêu cầu, nghỉ lần lượt tối đa 1, 2, 4 giây thì dùng tối đa 27 giây trước phần chờ quota. Dùng một deadline chung để tính cả hàng đợi. Nếu nguồn yêu cầu chờ thêm 60 giây, lên lịch lại sau hạn cho phép. Timeout kết nối hoặc chờ giữa hai lần đọc riêng lẻ chưa giới hạn tổng thời gian tải.

## 3. Mất phản hồi sau khi ghi

Một receipt mô tả nguồn, phiên, khoảng, số trang, checksum nội dung, số dòng và vị trí lưu. Ví dụ dưới chỉ mô phỏng cách quyết định sau khi tra cứu. Giả sử một writer, biên nhận đã xác minh cùng object và phép tra cứu có thể phân biệt vắng thật với chưa rõ.

```python
def decide(receipts, batch_key, digest, verified):
    if not verified:
        return "inspect"
    if batch_key not in receipts:
        return "write_once"
    if receipts[batch_key] == digest:
        return "reuse"
    return "quarantine"

key = ("orders", "snapshot-17", 2)
ledger = {key: "abc"}
assert decide(ledger, key, "abc", True) == "reuse"
assert decide(ledger, key, "xyz", True) == "quarantine"
assert decide({}, key, "abc", False) == "inspect"
assert decide({}, key, "abc", True) == "write_once"
```

Trong hệ nhiều writer, kiểm tra rồi ghi tách rời tạo ra race. Dùng ghi có điều kiện hoặc ràng buộc duy nhất trong giao dịch, sau xung đột phải đọc lại. Nếu object đã tồn tại nhưng thiếu receipt, đối chiếu trước khi nhận lại. Một lần làm mới hợp lệ có phiên nguồn khác phải có khóa riêng.

## 4. Có thể đẩy mốc qua đâu?

Giả sử đã lưu chắc trang 1, 3 và 4. Chỉ nâng mốc liên tục tới 1. Khi trang 2 thành công, có thể nhảy tới 4 nếu các receipt cùng phiên và kế hoạch tải xác nhận không thiếu trang. Với khoảng độc lập có thể dùng mốc riêng cho từng khoảng. Trong cả hai cách, chỉ công bố mart sau khi kiểm đủ khóa, số dòng, tổng và số dòng lỗi theo quy tắc nghiệp vụ.

**Dấu hiệu phân biệt.** Nếu hàng đợi đầy nhưng quota còn, đo thời gian writer và tốc độ ghi. Nếu hàng đợi trống và tỷ lệ 429 cao, kiểm các tiến trình dùng chung tài khoản. Nếu số trang khớp nhưng khóa thiếu, rà snapshot và thứ tự phân trang trước khi tăng retry.

[Python và xử lý theo iterator](https://docs.python.org/3/library/itertools.html) · [Phỏng vấn Q17–Q24](../../../09_DE_Interview/03_python_ingestion.md) · [Viết hàm checkpoint](../../../09_DE_Interview/10_live_coding.md)
