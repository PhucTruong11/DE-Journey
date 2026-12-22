# Airflow và dbt · từ một lần chạy đến bản người dùng đọc được

Một dashboard dùng kết quả của 12 model Gold. Lúc 07:00 hệ thống bắt đầu nạp, đến 07:12 có 11 bảng ứng viên mới. Bảng thứ 12 lỗi. Câu hỏi của người trực là bảng nào đang được người dùng đọc và từ bước nào có thể chạy lại an toàn.

Đây là quy trình tham khảo dựa trên [kiến trúc LapLapTech](../../../07_LapLapTech_Pipeline/05_System_Architecture/README.md). Tên tệp artifact theo dbt, còn mẫu liên kết phiên dưới đây là đề xuất cho dự án mới.

## 1. Ai ra quyết định ở mỗi bước?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  G["Git · SQL, YAML, macro, dependency"] --> C["CI · test trên dữ liệu cô lập"]
  C --> I["Release · image và manifest tương thích"]
  I --> O["Airflow · DAG và phụ thuộc Cosmos"]
  O --> A["Ingest · Python"]
  A --> F["Freshness · nguồn nào đã sẵn sàng?"]
  F --> D["Build · dbt và adapter"]
  D --> W[("Warehouse · ứng viên")]
  D --> R["Thu artifact đúng lần thử"]
  W --> V["Đối soát độc lập"]
  R --> V
  V --> P{"Đủ điều kiện công bố?"}
  P -->|Có| T["Commit và ghi phiên"]
  P -->|Không| X["Giữ bản đang phục vụ"]
  T --> E["Thông báo downstream và đọc lại"]
```

- **Airflow** tạo DAG run, xếp lịch task theo phụ thuộc và giới hạn tài nguyên. Task instance có thể có nhiều lần thử. Với lịch theo khoảng, kiểm data interval thực tế và múi giờ. Với lịch theo asset, lấy kỳ dữ liệu từ hợp đồng của sự kiện hoặc metadata nguồn. [Airflow giải thích DAG run và trạng thái task cuối](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html).
- **Cosmos** trong dự án mẫu chuyển đồ thị model đã phát hành thành phụ thuộc task. Graph tại scheduler và mã thật trong container cần cùng release. Nếu đổi `ref()` nhưng scheduler còn dùng manifest cũ, thứ tự thực thi có thể sai. Xem [thiết kế phát hành của dự án](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/docs/plans/cosmos.md).
- **Docker** cung cấp môi trường chạy. Image chứa mã và dependency. Mount hoặc kho artifact phải còn sau khi container kết thúc nếu bước sau cần bằng chứng. Trước khi quy lỗi SQL, kiểm phiên bản image, đường dẫn, quyền đọc ghi và hạn mức RAM.
- **dbt** dựng SQL theo target, macro và adapter. `source()` trỏ tới nguồn đã khai báo, `ref()` nối các tài nguyên trong graph. Data test tìm bản ghi vi phạm logic. Một model chạy thành công chưa đảm bảo consumer dùng đúng chỉ số.
- **Warehouse và bước publish** chịu trách nhiệm trạng thái người đọc thấy. Cách bảo đảm nhiều bảng cùng phiên phụ thuộc giao dịch và cách reader mở snapshot. [PostgreSQL 16](https://www.postgresql.org/docs/16/transaction-iso.html) nêu rõ hai câu SELECT ở Read Committed có thể thấy hai ảnh khác nhau ngay cả trong một transaction.

## 2. Nối đúng log của Airflow với kết quả dbt

Ví dụ minh họa cho một lần build được retry. Giữ phạm vi `batch_id=B17` khi đổi lần thử nếu đầu vào và cutoff vẫn như cũ.

| Bằng chứng | Freshness | Build lần 1 | Build lần 2 |
| --- | --- | --- | --- |
| Airflow run | R51 | R51 | R51 |
| Task và lần thử | freshness / 1 | build / 1 | build / 2 |
| dbt invocation minh họa | F1 | M1 | M2 |
| Kết quả | Nguồn event đạt | Thiếu model hãng do lỗi | Đạt trong phạm vi đã chọn |
| Cần kiểm thêm | Có đủ 6 nguồn không? | Bảng nào đã ghi? | Có đủ toàn bộ bảng và test bắt buộc cho B17 không? |

**Một DAG run có thể gọi dbt nhiều lần.** Dùng cặp run, task, lần thử và release để tìm thư mục artifact. Sau đó nối `unique_id` của kết quả tới node trong manifest tương ứng. Không buộc F1 và M2 có cùng invocation ID. Nếu lần hai chỉ chạy nhánh bị lỗi, cần bằng chứng các ứng viên còn lại thuộc cùng đầu vào, release và phạm vi. Nếu không chứng minh được, dựng lại tập ứng viên thống nhất.

| Tệp | Mở để xem | Câu hỏi vẫn còn |
| --- | --- | --- |
| [manifest.json](https://docs.getdbt.com/reference/artifacts/manifest-json) | Quan hệ, dependency, cấu hình và tập node dự kiến | Node nào thực sự chạy trong lần này? |
| [run_results.json](https://docs.getdbt.com/reference/artifacts/run-results-json) | Trạng thái, thời lượng và thông báo của các node được thực thi | Có node bắt buộc nào nằm ngoài selection hoặc bị skip? |
| [sources.json](https://docs.getdbt.com/reference/artifacts/sources-json) | Kết quả kiểm freshness của nguồn có cấu hình trong lần kiểm | Dữ liệu giữa hai mốc có bị thiếu? Nguồn nào không được kiểm? |
| Biên bản reconcile và publish | Khóa thiếu/thừa, tổng kiểm soát, mã ứng viên và phiên đã commit | Người đọc có đang dùng cache hoặc bộ lọc cũ? |

Lưu artifact riêng theo lần gọi. Nếu mỗi task ghi cùng đường dẫn và bước cuối lấy tệp mới nhất, một lệnh nhỏ chạy sau có thể che kết quả toàn graph.

## 3. Quyết định chạy lại từ đâu

| Dấu hiệu | Kiểm tra trước | Phạm vi xử lý sau khi xác nhận |
| --- | --- | --- |
| Task chưa bắt đầu | Dependency, pool, hàng đợi, worker, trạng thái của lần chạy trước | Sửa nguyên nhân chờ. Giữ nguyên dữ liệu đã ghi |
| Ingest lỗi sau khi mất kết nối | Đối chiếu trạng thái commit theo bảng, ID lô và số khóa | Chỉ đọc bù vùng thiếu khi xác định được phần đã bền vững |
| Freshness lỗi | MAX thời gian nạp, ngày nguồn theo múi giờ, thời điểm nguồn dự kiến sẵn sàng | Nguồn chưa phát thì đợi và thông báo trễ. Nếu thiếu tại đích, sửa ingestion trước |
| Model chậm | Thời gian chờ container, chờ lock và thời gian SQL | Tách queue khỏi execution. Tối ưu phép JOIN hoặc phạm vi đọc khi SQL thực sự chậm |
| Test quan hệ lỗi | Khóa con không có cha, mapping mới, thứ tự cập nhật dimension | Sửa dữ liệu hoặc hợp đồng, dựng lại model và nhánh bị ảnh hưởng |
| Publish mất phản hồi | Bản ghi publication, phiên hiện hành và dấu vết commit | Nếu đã công bố, kiểm người đọc trước khi cân nhắc chạy lại. Nếu chưa, kiểm ứng viên còn hợp lệ |
| DAG xanh, ngày báo cáo cũ | Task cuối dùng trigger rule nào, task nào bị skip, kỳ đã duyệt và cache | Kiểm điều kiện thành công theo sản phẩm. Một task dọn dẹp thành công có thể che lỗi nhánh trước |

## 4. Thay đổi một macro mà không làm lệch lịch sử

Giả sử cách chuẩn hóa tên trang thay đổi. CI cần ít nhất mẫu tên cũ, tên mới, giá trị lạ, cùng ID xuất hiện lại và phiên qua nửa đêm. So tập khóa event, phiên-ngày và KPI trước/sau trên cùng fixture. Nếu SQL chỉ quét cửa sổ ngắn, đổi macro hôm nay không tự cập nhật dữ liệu cũ.

1. Xác định model trực tiếp sử dụng macro và consumer phụ thuộc. Quyết định tính lại kỳ cũ hay công bố định nghĩa mới từ ngày hiệu lực.
2. Đóng gói image và manifest của cùng commit. Ghi rõ target, schema ứng viên, cách kiểm tra và phiên có thể quay lại.
3. Thử lỗi trước commit cuối và kiểm reader vẫn đọc bản cũ. Thử một lần replay và so khóa lẫn giá trị.
4. Sau phát hành, so chỉ số theo ngày, kiểm watermark và đọc bằng quyền BI. Nếu code cũ không đọc được schema mới, chỉ quay lại image sẽ chưa đủ. Cần khôi phục tương thích dữ liệu hoặc công bố bản sửa.

[Airflow](README.md) · [dbt selection và artifact](../../../04_Data_Processing/01_dbt/manual/05_execution_selection_and_artifacts.md) · [Ca trực LapLapTech](../../../07_LapLapTech_Pipeline/09_Operations/README.md)
