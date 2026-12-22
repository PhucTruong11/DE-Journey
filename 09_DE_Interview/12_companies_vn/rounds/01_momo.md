# MoMo · Có thể chốt doanh số lúc 07:00?

[Đề và nguồn tham khảo Q73–Q80](../01_momo.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** Bộ phận vận hành muốn thấy thanh toán trong hai phút. Kế toán cần bảng doanh số ròng theo đối tác trước 07:00 hôm sau. Một khoản hoàn có thể về trễ ba ngày. Vẽ từ nguồn đến hai màn hình. Đặt logic đối soát ở đâu?

**Khi ứng viên hỏi lại**, cho biết ngày theo giờ Việt Nam, kỳ kế toán theo ngày ghi sổ của từng bút toán, chỉ có VND. Sổ giao dịch nội bộ xác nhận số đã ghi. Tệp đối tác xác nhận số đối tác ghi nhận. Mỗi lần sửa có version tăng và chứa đầy đủ giá trị thay thế.

<details>
<summary>Mở sơ đồ và cách thuyết trình</summary>

```mermaid
flowchart LR
  A["Callback đối tác"] --> B["Kafka · giữ từng lần nhận"]
  B --> C["Xử lý theo payment_id"]
  C --> D["Bảng trạng thái tạm · dưới 2 phút"]
  E["Sổ giao dịch"] --> F["Raw · lô và phiên nguồn"]
  G["File đối tác"] --> F
  B --> F
  F --> H["dbt · chuẩn hóa từng bút toán"]
  H --> I{"Đủ nguồn và khớp theo khóa?"}
  I -->|Có| J["Mart theo đối tác và ngày ghi sổ"]
  I -->|Không| K["Danh sách lệch và phiên tốt gần nhất"]
```

**Nói trong 60 giây.** “Em tách trạng thái khách vừa nhìn thấy khỏi số kế toán đã đối soát. Khi callback của P1 lặp, em vẫn giữ từng lần nhận để điều tra. Bảng trạng thái chỉ đổi khi có phiên hợp lệ. Kế toán cần từng bút toán thu và hoàn, mỗi bút toán có khóa riêng. Em chỉ chuyển báo cáo sang lô mới sau khi khớp hai phía theo đối tác, mã bút toán và tiền tệ.”

Nếu P1 thu 100 ngày 1 và hoàn 20 ngày 3, báo cáo theo ngày ghi sổ cho +100 rồi −20. Báo cáo theo ngày bán có thể điều chỉnh ngày 1 về 80. Gắn nhãn riêng cho hai chỉ số. Tệp đối tác và sổ nội bộ là hai phía để so, cộng cả hai sẽ nhân đôi tiền.

**Vì sao chọn stack?** Kafka hữu ích khi cần lưu và phát lại sự kiện cho nhiều bên. Nếu nguồn ít và ghi thẳng vào bảng có khóa duy nhất đáp ứng hai phút, thử kiến trúc đơn giản đó trước. Kho SQL chạy phép so theo lô, dbt quản lý model và test, Airflow chờ đủ tệp rồi điều phối kiểm tra và chuyển phiên.

</details>
