# 05 · Từ mô hình đến dự đoán dùng được

Đội hỗ trợ cần danh sách 20 dòng hàng trước 8 giờ sáng. Một bảng điểm đã đối soát có thể đáp ứng yêu cầu đó. Nếu cần quyết định ngay khi nhận yêu cầu, phải đo cả thời gian lấy feature, chấm điểm và trả kết quả. Chọn cách phục vụ từ thời hạn của quyết định.

## Ba đường phục vụ

| Đường | Đơn vị xử lý | Cách xử lý lỗi |
| --- | --- | --- |
| Batch | Tập đơn đủ điều kiện tại một mốc T | Ghi bản ứng viên, đối soát khóa rồi đổi bản công bố. Cho biết tuổi bản cũ |
| Streaming | Sự kiện có ID, thời điểm và phiên bản | Khử trùng, giới hạn thời gian giữ state, upsert theo khóa. Tách sự kiện quá trễ để xử lý bù |
| API đồng bộ | Một yêu cầu có danh tính và hạn trả | Đặt timeout, kiểm tuổi feature, trả trạng thái thiếu hoặc chuyển quy trình dự phòng |

Một dịch vụ có thể chỉ đọc bảng điểm batch. Hỏi rõ điểm được **tính lúc nào** và **đọc lúc nào**. API phản hồi nhanh vẫn có thể trả điểm của hôm qua.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  D["Snapshot dữ liệu và nhãn"] --> T["Train và đánh giá"]
  T --> G{"Đạt ngưỡng đã chốt?"}
  G -->|Có| R["Registry · bản được duyệt"]
  G -->|Chưa| H["Giữ bản hiện hành"]
  R --> B["Chấm điểm batch"]
  R --> A["API chấm điểm"]
  F["Định nghĩa feature"] --> O["Lịch sử offline"]
  F --> N["Giá trị online"]
  O --> B
  O --> T
  N --> A
  B --> P["Ghi dự đoán và phiên bản"]
  A --> P
  P --> M["Ghép nhãn khi đủ tuổi"]
  M -.-> G
```

## Bốn thứ phải tìm lại được

1. **Tập huấn luyện** có danh sách nguồn, snapshot, mốc chốt nhãn và tiêu chí chọn mẫu. Có thể dựng lại các giá trị đã biết ở T.
2. **Feature store** quản lý thực thể, định nghĩa và cách đọc đặc trưng. [Feast](../../04_Data_Processing/07_Feast/manual/README.md) minh họa đường offline và online. Với một batch đơn giản có thể dùng bảng phiên bản hóa.
3. **Experiment tracking** lưu mỗi lần thử, tham số, seed, mã nguồn, môi trường và chỉ số. [Model registry](https://mlflow.org/docs/latest/ml/model-registry/) quản lý phiên bản và tham chiếu tới artifact. Ghi lại phiên bản cụ thể được giải ra tại thời điểm phục vụ nếu dùng alias.
4. **Bản phát hành** ghép model, bộ tiền xử lý đã fit, schema, phiên bản feature, ngưỡng quyết định, image và quy tắc dự phòng. Một model cũ đi cùng bộ mã hóa mới có thể vẫn chạy nhưng cho điểm sai.

## Hợp đồng API đọc điểm

Ví dụ thiết kế REST với FastAPI. Dịch vụ suy ra shop từ phiên xác thực, kiểm người gọi có quyền trên dòng hàng và đọc điểm đã công bố trong database. Client gửi `GET /v1/lines/L2/return-score`. Khi thành công, dịch vụ trả dữ liệu có kiểu.

```json
{
  "line_id": "L2",
  "as_of": "2026-01-10T10:30:00Z",
  "feature_at": "2026-01-10T09:55:00Z",
  "release": "returns-r17",
  "score_kind": "ranking",
  "score": 0.82,
  "status": "ready"
}
```

Trong ví dụ [mẫu L2](03_features_labels_and_time.md), snapshot cách T 35 phút. Nếu hợp đồng cho phép dưới 60 phút, feature này đạt. Còn phải kiểm tuổi **điểm** so với giờ đọc. Khi hết hạn trả `status=stale` và `score=null` theo hợp đồng ứng dụng. Giao diện chuyển sang kiểm thủ công. Điểm xếp hạng 0,82 không đủ để báo khách có 82% khả năng trả hàng.

Khi cần chấm mới, có thể dùng POST với [request body được kiểm kiểu](https://fastapi.tiangolo.com/tutorial/body/). Đóng băng T, phiên bản và input cho lần thử lại. Với yêu cầu có ghi kết quả, lưu khóa chống trùng theo shop và request ID cùng dấu kiểm payload. Cùng khóa khác nội dung phải báo xung đột. Tách việc ghi điểm khỏi hành động gửi thông báo.

## Đưa lên môi trường dùng thật

| Giai đoạn | Bằng chứng để đi tiếp |
| --- | --- |
| CI khi đổi code | Test khóa, thời gian, thứ tự cột, giá trị thiếu. Chạy tập mẫu cố định qua cả batch và API, so feature rồi so điểm theo sai số cho phép |
| Đóng gói | [Linux](../../01_Foundation/05_Linux/manual/README.md) quản lý tiến trình và tài nguyên. [Docker](../../03_Orchestration_And_Deployment/02_Docker/manual/README.md) đóng gói runtime đã khóa phụ thuộc. Kiểm khởi động, bộ nhớ và tải mô hình |
| CD | Chạy song song để so kết quả mà chưa tác động người dùng (shadow). Sau đó phân một nhóm nhỏ ổn định dùng bản mới (canary), theo dõi độ trễ và tỷ lệ lỗi |
| Huấn luyện lại (CT) | Dựng ứng viên từ nhãn đủ tuổi. So với bản hiện hành trên cùng kỳ, cùng phân khúc và cùng năng lực kiểm. Duyệt phát hành riêng |
| Phục hồi | Chuyển con trỏ về cả bộ phiên bản tương thích, vô hiệu cache cũ, cô lập điểm sai, đối soát trước khi tính bù. Kiểm riêng các hành động đã xảy ra |

Ví dụ batch có 1.000 khóa dự kiến, 990 điểm và 10 dòng thiếu feature. Chỉ chấp nhận khi hai tập đầu ra không trùng, hợp đúng tập khóa đầu vào, số lỗi nằm trong ngưỡng và có quy trình xử lý 10 dòng đó. Tổng số dòng khớp vẫn có thể che một khóa lặp và một khóa mất.

## Sự cố thuộc tầng nào?

- **Ngay khi phục vụ** đo p95 độ trễ, tỷ lệ timeout, tuổi dữ liệu, tỷ lệ thiếu theo kênh và sai lệch offline/online. Nếu thứ tự cột bị đảo, sửa pipeline trước khi cân nhắc train lại.
- **Chưa có nhãn** có thể thấy phân phối đầu vào thay đổi (data drift). So với kỳ tham chiếu cùng mùa và kiểm thay đổi nguồn. Chưa đủ cơ sở kết luận mô hình xuống cấp.
- **Đã có nhãn** đo lại precision@K, sai số hoặc độ hiệu chỉnh. Quan hệ giữa đầu vào và kết quả có thể đổi (concept drift). Kiểm cả chính sách chọn mẫu và tác động của can thiệp.

Đọc thêm [quy tắc vận hành ML](https://developers.google.com/machine-learning/guides/rules-of-ml) và [CI, CD và CT trong MLOps](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning).

[Tiếp theo · RAG](06_rag_pipeline.md) · [So sánh kiến trúc](../cases/01_platform_comparison.md) · [Mục lục](../README.md)
