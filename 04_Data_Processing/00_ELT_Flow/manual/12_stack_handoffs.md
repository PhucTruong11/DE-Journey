# Từ câu hỏi đến bản công bố · dữ liệu và trách nhiệm qua từng bước

Một job kết thúc lúc 07:12. Đến 07:15 người dùng vẫn xem số cũ. Để xác định lỗi nằm ở đâu, cần lần theo ba thứ riêng biệt. Dữ liệu đã đến đâu? Ai quyết định dữ liệu đủ tốt? Người đọc đang thấy phiên bản nào?

## Chọn đường đi theo đầu ra

| Bạn đang chịu trách nhiệm về | Luồng cần đọc | Khi nào coi là xong? |
| --- | --- | --- |
| Dashboard nhiều bảng | [LapLapTech · một lượt vận hành](../../../07_LapLapTech_Pipeline/09_Operations/README.md) | Các tab dùng cùng phiên Gold đã đối soát và đúng kỳ |
| Kho dữ liệu nghiên cứu | [Stock_Prediction · kiểm tra theo từng mã](../../../08_Stock_Prediction/09_Operations/README.md) | Các khóa và thời điểm nhận đã khớp giữa Bronze và Silver. Báo cáo cần thêm điều kiện riêng |
| Điều phối và phát hành | [Airflow, Cosmos, Docker và dbt](../../../03_Orchestration_And_Deployment/01_Airflow/manual/06_airflow_dbt_release.md) | Có đủ bằng chứng đúng lần chạy, đúng mã và đúng đầu vào |
| Nhiều engine đọc chung bảng | [PySpark, Iceberg, Lakekeeper và Trino](../../02_Spark/manual/05_lakehouse_execution.md) | Đầu đọc độc lập kiểm đúng snapshot đã commit |
| Cảnh báo theo sự kiện | [Kafka, Flink và dữ liệu đến muộn](../../06_Flink/manual/01_trade_window_recovery.md) | Khôi phục xong không đếm trùng, kết quả sửa có thể truy vết |
| Trực vận hành | [Từ cảnh báo tới đóng sự cố](../../../05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md) | Người dùng đã đọc được bản đúng và biết kỳ nào từng bị ảnh hưởng |

Hai hàng đầu bám theo mã dự án. Những hàng sau là bài thiết kế và vận hành tham khảo. Chỉ thêm nhánh phân tán hoặc stream khi có yêu cầu cụ thể.

## Một lô đi qua hệ thống như thế nào?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  Q["0 · Ai quyết định, cần số nào, vào lúc nào?"] --> K["1 · Chốt grain, khóa, cửa sổ và nguồn"]
  K --> P["2 · Python đọc API, file hoặc database"]
  P --> R["3 · Ghi Raw và dấu vết lô"]
  R --> V{"4 · Có đúng cấu trúc và đủ phạm vi?"}
  V -->|Thiếu| X["Cách ly, giữ bằng chứng và khoanh vùng"]
  X -->|Bổ sung đúng phần thiếu| P
  V -->|Đủ| B["5 · Chuẩn hóa, chọn phiên bản và ghép dimension"]
  B --> M["6 · Tính chỉ số trên tập đủ điều kiện"]
  M --> D{"7 · Đối soát khóa, giá trị và kỳ"}
  D -->|Lệch| H["Giữ bản cũ và tìm lớp sai đầu tiên"]
  D -->|Khớp| W["8 · Công bố và ghi phiên bản"]
  W --> U["9 · Đọc lại như người dùng"]
  U --> F["10 · Quyết định và ghi nhận phản hồi"]
  F -.-> Q
```

### 0–1 · Định nghĩa kết quả trước khi chọn công nghệ

Ví dụ minh họa xuyên suốt là báo cáo sáng về phiên xem laptop. Người phụ trách muốn biết tỷ lệ phiên có xem chi tiết và vào trang so sánh trong ngày D. Chốt ngày theo giờ Việt Nam, mỗi dòng là một phiên trong một ngày, tử số là giao của hai nhóm, mẫu số là phiên có chi tiết. Mẫu bằng 0 thì trả NULL kèm số phiên. Nếu người dùng thêm chữ **sau**, phải giữ thứ tự sự kiện. Xem [cách đổi định nghĩa](../../../07_LapLapTech_Pipeline/03_Grain_And_Metrics/README.md).

Đặt hạn đọc được, ví dụ 07:30 hôm sau. Tách phạm vi ngày D khỏi thời điểm chốt C. Một sự kiện thuộc D nhưng nhận sau C có thể tạo bản điều chỉnh. Lưu cả kỳ dữ liệu và thời điểm chốt trong báo cáo.

### 2–4 · Giao dữ liệu từ nguồn sang nơi có thể chạy lại

| Nguồn | Đơn vị đọc và cách tiếp tục | Bằng chứng cần chuyển tiếp |
| --- | --- | --- |
| API JSON phân trang | Chốt khoảng `[start, end)`. Theo cursor của nguồn, phát hiện trang lặp, dừng khi đạt điều kiện kết thúc của API | Số trang, thời điểm nhận, phiên bản schema, checksum, khóa đầu và cuối. Lỗi giữa trang giữ trạng thái chưa đủ |
| CSV từ đối tác | Chờ manifest hoặc dấu hiệu giao file hoàn tất. Kiểm encoding, dấu phân cách và header trước khi đọc theo tên | ID phiên giao, checksum, số dòng và các dòng không parse được. Tên file cũ với checksum mới là bản sửa cần xét |
| Database | Chia theo khóa ổn định. Nếu nhiều dòng trùng `updated_at`, dùng thêm ID để phân trang trong cùng một ảnh đọc nhất quán | Biên trên đã chốt, khóa cuối, phạm vi snapshot và cách nhận biết xóa. Dùng [CDC](../../03_Kafka/manual/01_cdc_and_replay.md) khi cần giữ thay đổi trung gian |
| File Parquet | Chỉ đọc danh sách file thuộc phiên đã chốt. Kiểm kiểu vật lý và partition trước khi hợp nhất | Danh sách file, schema, số khóa, min/max thời gian và phiên dữ liệu. Hai file cùng tên ở hai lần ghi có thể khác nội dung |

**Ví dụ mất trang.** Ba trang dự kiến chứa 2, 2 và 1 sự kiện. Nếu trang hai bị thay bằng bản sao trang một, đếm thô vẫn ra 5. Đếm theo ID chỉ ra 3. Giữ hai biên, mã trang và dấu vết lần nhận để đọc lại phần thiếu. Với API có dữ liệu thay đổi giữa lúc đọc, cần xác nhận cursor có giữ cùng snapshot hay phải đọc chồng và đối soát lại.

**Quyết định ETL hay ELT** phụ thuộc dữ liệu được phép lưu. Trường nhạy cảm cần loại hoặc mã hóa theo chính sách trước vùng lưu tương ứng. Có thể kiểm định dạng, thời gian và giá trị ngay khi nạp, rồi để SQL tính quy tắc kinh doanh sau khi đã lưu đầu vào hợp lệ. Xem [ràng buộc từng stage](02_elt_architecture_and_stage_io.md) và [case đổi schema](11_cleaning_and_schema_evolution_case.md).

### 5–7 · Đi từ dòng tới chỉ số

| Lớp trong ví dụ | Input → output | Phép kiểm độc lập |
| --- | --- | --- |
| Chuẩn hóa | Event gốc → một phiên bản hợp lệ mỗi ID | Khóa được chấp nhận, cách ly, bản trùng và dòng ngoài phạm vi phải giải thích hết input |
| Ghép dimension | ID laptop → phiên bản catalog phù hợp thời điểm | So số dòng và số khóa trước/sau JOIN. Đếm khóa không khớp và khóa khớp nhiều bản |
| Gộp phiên | Event → một hàng mỗi `session_id × ngày` | Kiểm khóa duy nhất và số phiên có cả hai trang không vượt từng tập thành phần |
| Mart | Phiên-ngày → một hàng mỗi ngày | Tính độc lập từ event ở ngày mẫu. Khi gộp kỳ, cộng tử và mẫu rồi mới chia |
| Công bố | Mart ứng viên → phiên được phép đọc | So tập bảng dự kiến với tập thực tế, xác minh kết quả kiểm thuộc đúng phiên |

**Ví dụ chạy lại.** Lô có 5 event duy nhất. A có cả hai trang, B chỉ có chi tiết, C chỉ vào so sánh, D chỉ xem chi tiết. Tỷ lệ là 1/3. Một sự kiện tới muộn bổ sung trang so sánh cho B làm tỷ lệ thành 2/3. Khi replay lại sự kiện này, số event vẫn là 6 và tỷ lệ vẫn là 2/3. Nếu số event thành 7 mà tỷ lệ vẫn đúng, đó vẫn là lỗi ở tầng event. Kiểm cả hai grain.

### 8–10 · Xác nhận quyền đọc và khả năng phục hồi

Tách **đã lưu**, **đã kiểm** và **đã công bố**. Cách triển khai đề xuất là mỗi lần thử ghi log riêng, mỗi lô hợp lệ giữ một định danh cố định và mỗi lần công bố tạo một phiên. Đổi con trỏ đọc chỉ khi ứng viên còn hợp lệ. Sau đó dùng đúng quyền người xem để kiểm ngày, tử, mẫu và thời điểm cache được tạo.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
  participant A as Điều phối
  participant W as Worker
  participant S as Kho dữ liệu
  participant T as Kiểm định
  participant R as Người đọc
  A->>W: Giao batch B và lần thử 1
  W->>S: Ghi ứng viên B
  S-->>W: Ghi bền vững
  W--xA: Mất phản hồi
  A->>S: Kiểm bằng chứng theo B
  alt Đủ input và ứng viên đúng phiên
    A->>T: Kiểm lại B
    T-->>A: Kết quả theo B
    opt Tất cả điều kiện công bố đạt
      A->>S: Xác nhận phiên B một lần
      R->>S: Đọc lại đúng phiên và ngày
    end
  else Thiếu hoặc xung đột
    A->>W: Khoanh vùng và chuẩn bị lần thử 2
  end
```

Trong thiết kế này, mất phản hồi có thể xảy ra sau commit. Nếu kho đã xác nhận B là phiên phục vụ, chỉ cần kiểm người đọc và sửa trạng thái điều phối theo quy trình. Ghi lại mù quáng có thể nhân dữ liệu hoặc gửi thông báo lần hai.

## Khi dự án nhỏ, phần nào có thể gộp?

Một người phân tích một file hằng ngày có thể bắt đầu bằng Python, file có phiên bản, DuckDB và một báo cáo kiểm tra. Thêm dbt khi nhiều model dùng chung định nghĩa. Thêm lịch và điều phối khi có phụ thuộc, yêu cầu retry và người trực. Chọn nơi phục vụ riêng khi nhiều người cần đọc đồng thời hoặc phải công bố nhiều bảng cùng lúc. [So sánh hai dự án](../../../05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) cho thấy cùng một bước nghiệp vụ có thể là view, bảng, file hoặc cả giao dịch.

[Quay về ELT](README.md) · [Lộ trình](../../../DE_Hub/README.md)
