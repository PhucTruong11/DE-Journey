# FPT Software · Chuyển công nợ từ hai hệ thống

[Đề và nguồn tham khảo Q89–Q96](../03_fpt_software.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** CRM giữ thông tin khách hàng, ERP giữ hóa đơn. Khách hàng muốn chuyển sang hệ thống mới cuối tuần và cần giải thích mọi dòng lệch. Bạn xây dựng pipeline nào? Ai được quyền quyết định hai khách là một?

**Khi ứng viên hỏi lại**, mã khách chỉ duy nhất trong từng công ty con. Có bảng mapping do khách duyệt. ERP hỗ trợ snapshot kèm vị trí log thay đổi. CRM chỉ xuất file đầy đủ mỗi đêm. Hệ đích cho nhập theo lô và trả kết quả từng dòng.

<details>
<summary>Vẽ hai cách thu dữ liệu và điểm dừng nghiệp vụ</summary>

```mermaid
flowchart LR
  A["CRM · file đủ theo ngày"] --> R["Raw · checksum và mã lô"]
  B["ERP · snapshot và CDC"] --> R
  R --> S["Staging · giữ mã gốc và kiểu chuẩn"]
  M["Mapping có phiên đã duyệt"] --> V{"Mỗi hóa đơn khớp đúng một khách?"}
  S --> V
  V -->|Sai| Q["Cách ly và giao chủ dữ liệu"]
  V -->|Đúng| C["Nạp khách hàng trước"]
  C --> I["Nạp hóa đơn sau"]
  I --> D["So nguồn với bản xuất từ đích"]
  D --> U{"Chủ nghiệp vụ duyệt?"}
  U -->|Có| P["Chuyển ứng dụng"]
  U -->|Chưa| H["Giữ hệ cũ"]
```

“Em dùng khóa nguồn gồm công ty và mã hóa đơn. Mỗi dòng giữ liên kết tới file hoặc vị trí log, phiên mapping và biên nhận đích. Mapping một mã sang nhiều khách sẽ bị giữ lại. Người quản lý dữ liệu khách hàng duyệt cách gộp, nhóm kỹ thuật cung cấp danh sách ảnh hưởng.”

Chọn Python để đọc file theo khối, SQL để kiểm quan hệ và đối chiếu công nợ theo công ty, khách và tiền tệ. Dùng Airflow khi cần quản lý phụ thuộc, retry và hạn giao nhiều lô. Chỉ thêm Spark nếu đo cho thấy khối lượng vượt thời hạn ở phương án đơn giản.

</details>
