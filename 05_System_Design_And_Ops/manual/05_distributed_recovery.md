# 05 · Khôi phục khi nhiều worker, nhiều nơi ghi và dữ liệu đến lệch

**Tình huống.** Báo cáo 07:00 mỗi sáng cần đơn, hoàn và phiên bản ánh xạ chiến dịch. Đơn có trên hai phân vùng. Đội vận hành có thể retry theo phân vùng. Người xem cần một kết quả nhất quán cho cả ngày. Phần này nối [CDC](../../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md), [state và replay](../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) với [kiến trúc vận hành](01_reference_architectures.md).

## 1. Khi nào có thể đọc?

| Cơ chế | Giải quyết | Vẫn phải kiểm |
| --- | --- | --- |
| Phân vùng theo shop hoặc khóa băm | Chia tải, đưa thay đổi cùng khóa về một nơi | Một shop quá lớn, đổi số phân vùng, thứ tự khi tái phân phối |
| Bản sao đọc | Tách bớt truy vấn khỏi nguồn ghi | Độ trễ sao chép. Đọc đơn mới và line cũ có thể sai dù hai truy vấn đều thành công |
| Snapshot nhất quán trong một nguồn | Cùng góc nhìn cho một lần đọc | Hai nguồn riêng có thể ở hai mốc khác nhau |
| Checkpoint theo phân vùng | Biết vị trí có thể nối tiếp sau lỗi | Tất cả đầu ra bền vững, gồm danh sách khóa bị ảnh hưởng |
| Manifest phát hành | Khóa phiên bản từng đầu vào, đầu ra và logic | Mọi consumer phải đọc qua cùng giao thức chọn phiên bản |

Ví dụ mốc đọc tiếp của hai phân vùng đơn là `{p0: 43, p1: 18}`. Một bản tin ở p0 tại 42 đã được xử lý. Điều đó không nói gì về p1. Để chốt hết ngày D, cần tín hiệu độc lập về độ phủ đến 00:00 D+1 theo giờ kinh doanh cho từng nguồn và phân vùng. Có thể dùng dấu hoàn tất, danh sách tệp và tổng do nguồn xác nhận. Phân vùng yên lặng có thể không có đơn hoặc đang mất kết nối.

## 2. Một lần ghi thành công, hai lần nhận

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
    participant S as Nguồn
    participant R as Bộ chuyển tiếp
    participant C as Consumer
    participant D as Kho đích
    S->>S: Commit đơn và outbox trong một giao dịch
    R->>S: Đọc message đã commit
    R->>C: O1 v2 với message m9
    C->>D: Ghi m9, state và nhóm cần tính lại
    D-->>C: Commit thành công
    Note over C: Dừng trước xác nhận
    R->>C: Gửi lại m9
    C->>D: Kiểm ID và nội dung rồi bỏ hiệu ứng trùng
    C-->>R: Xác nhận sau khi đã ghi bền
```

**Outbox** giải quyết trường hợp hệ thống nguồn có thể thay đổi ứng dụng ghi. Ghi nghiệp vụ và ý định gửi sự kiện trong cùng transaction nội bộ. Bộ chuyển tiếp vẫn có thể phát trùng. Khi không kiểm soát nguồn, xem giao thức CDC hoặc snapshot, đừng giả định thêm được outbox.

Tại đích có giao dịch, dùng khóa duy nhất trên `consumer × source × message_id`. Trong cùng giao dịch, ghi nhận ID, áp phiên bản hợp lệ và ghi tập cần tính lại. Nếu một bản gửi lại dùng ID m9 nhưng khác nội dung, cách ly. Nếu O1 v3 đã xóa, m9 v2 đến muộn không được tạo lại O1. Khi đích nằm ngoài giao dịch, lưu ý định bền vững, dùng khóa idempotency mà đích thực sự hỗ trợ hoặc tra biên nhận trước khi gửi lại. Hết thời gian chờ là kết quả chưa rõ. Không cam kết hiệu ứng đúng một lần nếu đích không có cơ chế xác minh.

## 3. Hai worker tranh quyền công bố

Giả sử `active = r17`. Worker X nhận quyền ghi thế hệ 8 rồi bị treo. Khi quyền đã hết hạn, Y nhận thế hệ 9. Khóa thuê có hạn vẫn cho phép X tiếp tục chạy sau khi tỉnh lại nếu nơi ghi không kiểm thế hệ.

| Bước | Điều kiện bảo vệ | Kết quả đọc |
| --- | --- | --- |
| X dựng bản c18, Y dựng c19 | Mỗi bản bất biến có đường dẫn riêng, chỉ đọc qua con trỏ | r17 |
| Y xác minh đủ cả hai phân vùng | Manifest ghi batch, code, schema, metric, count, totals, checksum và phiên bản mapping | r17 |
| Y công bố | Nơi quản lý con trỏ đổi có điều kiện trong một thao tác nguyên tử nếu active còn r17 **và** thế hệ hợp lệ là 9 | r19 |
| X tiếp tục với quyền cũ | Đích từ chối thế hệ 8. Không cho X ghi đè file của Y | r19 |
| Y mất phản hồi sau đổi | Đọc lại con trỏ và mã thao tác trước retry | r19 hoặc điều tra nếu đã có bản mới |

Đọc con trỏ một lần cho cả phiên báo cáo, ghim ID cho từng truy vấn và cache. Giữ bản cũ đủ lâu cho lượt đọc đang chạy trong phạm vi chính sách lưu. Nếu nền tảng thiếu thao tác đổi con trỏ có điều kiện, dùng một publisher được tuần tự hóa và cơ chế commit của kho phù hợp. Ghi nhiều bảng riêng rẽ chưa bảo đảm người đọc cùng thấy một phiên bản.

## 4. Bắt kịp sau sự cố

Ví dụ tồn 180.000 sự kiện, nguồn tiếp tục thêm 100/s. Tốc độ ghi bền tối đa đo được 250/s. Khi tải đều và không có retry, tốc độ giảm tồn là 150/s, cần **20 phút**. Nếu một phân vùng nóng nhận 90/s nhưng chỉ xử lý 75/s, nó tăng thêm 15/s dù tổng công suất có vẻ đủ.

- Đo tốc độ vào, ra, tuổi bản tin cũ nhất, thời gian chờ và thời gian commit theo phân vùng. Theo dõi p95 thời gian xử lý và lượng dữ liệu bị cách ly.
- Xác định nghẽn ở nguồn, shuffle, mạng hay đích. Khi đích bão hòa, giới hạn số yêu cầu đang xử lý, giảm concurrency và giãn retry có độ lệch ngẫu nhiên. Kiểm thời gian còn lại trước khi log nguồn hết hạn.
- Với [Spark](../../04_Data_Processing/02_Spark/manual/03_reliability_performance_streaming.md), so kích cỡ partition và thời gian của nhóm task chậm. Chỉ chia nhỏ khóa nóng khi có thể gộp lại đúng nghĩa. Không cộng số distinct từng mảnh nếu các tập giao nhau.
- Nếu đã mất đoạn log, đánh dấu khoảng thiếu, nối lại từ một snapshot có điểm cắt xác định. Nếu nguồn chỉ giữ current, không thể suy ra toàn bộ sự kiện lịch sử đã mất. Ghi hạn chế đó cho consumer.

## 5. Điều kiện kết thúc phục hồi

So tập phân vùng, khóa, version mới nhất, dấu xóa, tổng tiền theo ngày/kênh và số từ chối với bản tham chiếu tại cùng mốc. Đọc lại dashboard bằng quyền người dùng. Thử phát lại cùng đầu vào, xác nhận không nhân tiền, không gửi thông báo lần hai và không đổi bản được duyệt ngoài ý muốn. Ghi thời điểm dữ liệu phục vụ đúng trở lại và [kỳ vi phạm SLO](03_design_review.md).

Gợi ý đọc từ *Designing Data-Intensive Applications* và *Rebuilding Reliable Data Pipelines Through Modern Tools* trong [nhóm kiến trúc pipeline](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/05_Data_Engineering/ETL_and_Pipelines). Đối chiếu [AWS về transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) và [Google SRE về quá tải](https://sre.google/sre-book/handling-overload/). Các mốc, công suất và giao thức phát hành trên là thiết kế giả lập.
