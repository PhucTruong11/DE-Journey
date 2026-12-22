# Bốn bài toán DE kết hợp AI/ML

Các liên kết trỏ đến phiên bản cố định của mã hoặc tài liệu công khai. Các ví dụ tính tay và đề xuất kiểm tra là phần diễn giải cho DE Journey. Chưa chạy các hệ thống, xác minh hạ tầng hay tái lập số đo của tác giả.

| Nhu cầu | Đơn vị quyết định | Bằng chứng có giá trị nhất |
| --- | --- | --- |
| Chọn giao dịch để rà soát | Giao dịch tại thời điểm đánh giá | Feature đủ mới, điểm có nguồn gốc, năng lực kiểm |
| Bán vượt số phòng | Khách sạn và ngày nhận phòng | Phân phối số hủy và chi phí của từng lựa chọn |
| Ưu tiên kiểm hàng | Dòng hàng trong tập đủ điều kiện | Xếp hạng so với cách làm đơn giản, theo từng kênh |
| Hỏi dữ liệu bằng ngôn ngữ tự nhiên | Câu hỏi trong phạm vi quyền của người dùng | Định nghĩa chỉ số, lineage và kết quả truy vấn đúng grain |

## 1 · Ví điện tử và hai đường feature

[HuyyGiaa · tổng quan](https://github.com/HuyyGiaa/ewallet-data-ai-platform/blob/cd0926721b24a7e31bdc0cd9b81e125a9d54ee6a/README.md) → [Feature Store](https://github.com/HuyyGiaa/ewallet-data-ai-platform/blob/cd0926721b24a7e31bdc0cd9b81e125a9d54ee6a/docs/edai2/mlops/FEATURE_STORE.md) → [kiến trúc agent](https://github.com/HuyyGiaa/ewallet-data-ai-platform/blob/cd0926721b24a7e31bdc0cd9b81e125a9d54ee6a/docs/edai2/agents/AGENT_PLATFORM_ARCHITECTURE.md).

Tài liệu mô tả lịch sử Delta ở đường offline, Feast để định nghĩa và truy xuất feature, Redis để đọc online. Đường Airflow nạp theo lô và đường Flink đẩy cập nhật có nhịp khác nhau. Tài liệu còn nêu phần xử lý sửa đổi lịch sử cần hoàn thiện. Khi đối chiếu phải xác định feature nào đi theo từng đường và đọc lại giá trị đã ghi.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  D["Lịch sử Delta"] --> O["Dựng mẫu quá khứ"]
  D --> B["Nạp theo lô"]
  B --> R["Giá trị online"]
  S["Dòng sự kiện"] --> F["Flink cập nhật feature"]
  F --> R
  R --> M["Dịch vụ model"]
  M --> E["Điểm kèm phiên bản"]
  U["Câu hỏi"] --> A["Điều phối và công cụ"]
  A --> M
  E --> X["Giải thích có căn cứ"]
  O -.-> P["So tại cùng mốc khả dụng"]
  R -.-> P
```

Trong mô tả về Fraud Coordinator, LLM diễn dịch yêu cầu thành dữ liệu có cấu trúc để điều phối. Có đường giao tiếp giữa các agent và đường gọi công cụ qua gateway MCP. Điểm rủi ro phải truy nguyên được tới model.

**Kiểm gì khi hai đường cùng chạm một thực thể?** Giả sử online đã nhận bản 10:05 rồi batch gửi bản 10:00. Kiểm quy tắc ưu tiên phiên bản trước khi ghi đè, thử đọc lại, theo dõi giá trị quá cũ và xem lịch sử offline có tái tạo được lượt đọc đó hay không. Xem [SQL theo thời điểm](../manual/03_features_labels_and_time.md).

## 2 · Khách sạn cần xác suất dùng được

[huuphuoc-phamquang · bài toán và chi phí](https://github.com/huuphuoc-phamquang/hotel_booking-pipeline/blob/a1f7d507bcf6823d5cc31626518420f0b735c558/README.md) → [DAG chấm booking](https://github.com/huuphuoc-phamquang/hotel_booking-pipeline/blob/a1f7d507bcf6823d5cc31626518420f0b735c558/orchestration/dags/score_bookings.py) → [DAG theo dõi drift](https://github.com/huuphuoc-phamquang/hotel_booking-pipeline/blob/a1f7d507bcf6823d5cc31626518420f0b735c558/orchestration/dags/drift_monitor.py).

Dữ liệu mô phỏng có sự kiện đến trễ và thay đổi phân phối. Đường ngày chọn booking đủ điều kiện với `scored_date = booking_date + 1`. Đường chấm lại booking còn hiệu lực phục vụ đổi model. Đọc khóa `booking_id × scored_date` cùng `model_version` để biết điểm nào được sử dụng. Nếu cần tái dựng quyết định trước một lần ghi đè, lưu thêm lịch sử bản công bố.

**Vì sao không làm tròn tổng xác suất?** Giả sử hai booking, mỗi booking giữ một phòng cùng đêm, hủy độc lập với xác suất 0,2 và 0,5. Gọi C là số booking hủy.

| C | Phép tính | Xác suất |
| ---: | --- | ---: |
| 0 | 0,8 × 0,5 | 0,4 |
| 1 | 0,2 × 0,5 + 0,8 × 0,5 | 0,5 |
| 2 | 0,2 × 0,5 | 0,1 |

Kỳ vọng là 0,7 phòng. Theo quy tắc chi phí trong README, chọn số nguyên K lớn nhất sao cho `P(C < K) ≤ 1/(1+3)`. Bán vượt một phòng có xác suất thiếu phòng 0,4, vượt ngưỡng 0,25. **Chọn K = 0** dù làm tròn 0,7 cho kết quả 1. Đề xuất cần người phụ trách doanh thu duyệt.

Nếu khách đi theo đoàn, giả định độc lập có thể sai. Khi lưu trú nhiều đêm, kiểm công suất từng đêm. Theo dõi phân phối thời gian đặt trước như tín hiệu điều tra, rồi dùng nhãn đủ tuổi kiểm hiệu chỉnh và chi phí thực. Một cảnh báo drift chưa chứng minh cần thay model.

## 3 · Bán hàng đa kênh cần thứ tự ưu tiên

[Babyfat012 · nền tảng](https://github.com/Babyfat012/multi-channel-data-ai-platform/blob/ad845b949af17a56a117ce5ce361c2dd6e2d2525/README.md) → [thiết kế huấn luyện](https://github.com/Babyfat012/multi-channel-data-ai-platform/blob/ad845b949af17a56a117ce5ce361c2dd6e2d2525/docs/ml-llm-platform/training_pipeline.md) → [mã tính baseline và đánh giá](https://github.com/Babyfat012/multi-channel-data-ai-platform/blob/ad845b949af17a56a117ce5ce361c2dd6e2d2525/ml/train_lib.py) → [pipeline RAG](https://github.com/Babyfat012/multi-channel-data-ai-platform/blob/ad845b949af17a56a117ce5ce361c2dd6e2d2525/docs/ml-llm-platform/rag_pipeline.md).

Mã dùng LightGBM và giữ các ngày đặt hàng cuối để đánh giá. Cách so sánh đơn giản dùng tỷ lệ trả hoặc hoàn tiền theo SKU trong lịch sử 90 ngày, có giá trị dự phòng từ train. Điểm phục vụ xếp hạng. Biến `pr_auc` trong mã dùng `average_precision_score`, cần đối chiếu cách tính khi so với báo cáo khác.

**Quyết định.** Nếu mỗi ngày chỉ kiểm được 20 dòng, xem thêm precision@20 và số trường hợp tìm được so với baseline cùng ngày. Không cộng điểm xếp hạng để dự báo số hàng hoàn. Cửa sổ 30 ngày ở [bài dựng mẫu](../manual/03_features_labels_and_time.md) là giả định độc lập của bài học.

Đường RAG của dự án xử lý văn bản thành chunk và embedding, nạp pgvector rồi kiểm trước công bố. Khi một tài liệu ngắn lại, chỉ upsert các đoạn mới sẽ để sót đoạn cuối cũ. Kiểm thêm xóa đoạn không còn trong nguồn và phân biệt nguồn rỗng bất thường với xóa hợp lệ. Chỉ số xếp hạng đơn hàng không đo được lỗi truy xuất tài liệu.

## 4 · Trợ lý phân tích và metadata của dbt

Đường dẫn tham khảo thứ tư thiếu tên chủ kho. Hai ứng viên [GMH-Data](https://github.com/GMH-Data/Agent-harness-for-Business-Data-Analyst/blob/de0ef69d4d6388b694cae0ef71cde80f9553f0e1/README.md) và [TuanKiet0398](https://github.com/TuanKiet0398/Agent-harness-for-Business-Data-Analyst/blob/24ff19ba132bee20c06164926a8688cba1f2f428/README.md) có cùng nội dung README ở hai mốc trên. Phần này chỉ dùng nội dung chung, chưa xác định kho nào là liên kết gốc.

README mô tả AI RISSER với dữ liệu LapLapTech. Metadata bảng từ `schema.yml` của dbt được đưa vào Qdrant, truy xuất bảng liên quan để hỗ trợ sinh SQL cho BigQuery. Có các nhánh báo cáo và dashboard. Đọc riêng kiến trúc này và [ghi chú LapLapTech trong thư viện](../../05_System_Design_And_Ops/cases/laplaptech_pipeline.md) vì hai bên sử dụng kho dữ liệu khác nhau.

**Điểm cần kiểm.** Một truy vấn có thể chạy thành công dù nối fact sự kiện với nhiều dòng cấu hình rồi đếm phồng phiên. Bổ sung mô tả grain, khóa, quan hệ, timezone, chủ sở hữu, quyền và mốc công bố. Dùng mẫu nhỏ có kết quả đã biết để kiểm cả câu hỏi lẫn số liệu. Bắt đầu bằng [công cụ đọc chỉ số](../manual/07_agents_and_mcp.md) khi định nghĩa đã cố định.

[Đi tiếp · trợ lý laptop](02_laptop_assistant.md) · [Mục lục AI/ML](../README.md)
