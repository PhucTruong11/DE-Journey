# CDC · từ thay đổi trong database đến trạng thái phục vụ

API chỉ trả đơn đang tồn tại. Một đơn đã xóa sẽ biến mất khỏi trang kết quả, nên tăng lookback chưa chắc phát hiện được. Nếu cần lịch sử thay đổi, cân nhắc Change Data Capture (CDC). Khi chỉ cần snapshot cuối ngày và nguồn xuất được tập đầy đủ, đối chiếu hai snapshot có thể đơn giản hơn.

## Cắt từ snapshot sang log

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Một điểm nhất quán của nguồn"] --> B["Snapshot ban đầu"]
  A --> C["Log thay đổi được giữ từ điểm nối"]
  B --> D["Nạp trạng thái ban đầu"]
  C --> E["Đọc transaction đã commit"]
  D --> F["Hợp nhất theo key và thứ tự nguồn"]
  E --> F
  F --> G["Ghi state và dấu vết xử lý"]
  G --> H["Xác nhận vị trí đọc an toàn"]
  F --> I["Tập nhóm cần tính lại"]
```

Dùng giao thức snapshot của connector để gắn ảnh chụp với vị trí log tương ứng. Ghi thời gian trên đồng hồ ứng dụng rồi mới bật đọc log có thể tạo khoảng trống. Phải chứng minh mọi thay đổi đã commit thuộc snapshot hoặc phần log được xử lý, và vùng chồng được khử trùng. Nếu không còn log ở vị trí cần đọc, đánh dấu mất coverage và tái tạo từ nguồn nhất quán.

## Ba loại khóa trong cùng một bản tin

| Khóa | Dùng để làm gì? | Lỗi khi dùng sai |
| --- | --- | --- |
| shop × order | Tìm entity và chọn partition | Dùng mỗi order có thể gộp hai shop |
| Source instance × vị trí commit × thứ tự thay đổi trong transaction | Nhận dạng một thay đổi nếu connector bảo đảm tính duy nhất | Một transaction chứa nhiều dòng, dùng mỗi commit có thể làm mất dòng |
| Topic × partition × offset | Theo dõi tiến độ đọc trong lần phát này | Phát lại sang topic mới tạo offset mới |

Giữ operation, before/after khi nguồn cung cấp, event time, ingestion time, version schema và thông tin transaction. Nếu thiếu before, tra trạng thái trước từ kho có kiểm soát. Khôi phục thứ tự theo nguồn trong phạm vi có bảo đảm. Không so offset giữa hai partition. Nếu cần toàn bộ đơn và line cùng transaction, chờ dấu kết thúc và kiểm đủ thành phần trước khi công bố.

## Theo vết đổi kênh và xóa

Giả sử source cấp version tăng cho O1, net 130.000 ngày 20. Ledger dưới đây minh họa các delivery của cùng partition.

| Offset | Thay đổi | Hành động | Web / app ngày 20 |
| --- | --- | --- | --- |
| 40 | v1 tạo web | Khởi tạo state | 130.000 / 0 |
| 41 | v2 chuyển app | Đánh dấu cả nhóm cũ và mới | 0 / 130.000 |
| 42 | v2 giống nội dung | Ghi dấu nhận, giữ state | 0 / 130.000 |
| 43 | v3 xóa theo policy của case | Lưu version xóa, loại khỏi current | 0 / 0 |
| 44 | v1 phát lại | Bỏ bản cũ khi tính current | 0 / 0 |

Xóa vật lý tại nguồn có thể là dọn retention. Phải hỏi owner trước khi coi đó là nghiệp vụ hủy. Nếu xóa row current mà bỏ luôn version xóa, v1 có thể làm đơn sống lại. Cùng version nhưng khác nội dung phải cách ly và điều tra.

## Khôi phục khi sink đã ghi nhưng consumer chưa xác nhận

Giả sử đã xử lý tới offset 42, commit vị trí đọc tiếp là 43. Sink lưu v3 và trạng thái xử lý rồi consumer bị dừng. Khi đọc lại 43, so identity và version, không trừ thêm tiền. Xác nhận tiến độ chỉ sau khi hiệu ứng bền vững. Nếu mart chạy sau, phải ghi bền cả danh sách nhóm bị ảnh hưởng hoặc có thể tái tạo nó. Không dựa vào bộ nhớ tạm của consumer.

Theo dõi tuổi thay đổi chưa xử lý, lag theo partition, dung lượng log giữ ở nguồn, số bản cách ly, độ lệch current và release active. Đọc thêm [watermark và replay](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md) và [Flink](../../06_Flink/manual/README.md).

Đối chiếu 14/12/2026 với [PostgreSQL logical decoding, slots và exported snapshots](https://www.postgresql.org/docs/current/logicaldecoding-explanation.html) và [Apache Kafka design](https://kafka.apache.org/41/design/design/). Các version v1–v3 là giả định của ví dụ.
