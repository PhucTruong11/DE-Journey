# AI/ML cho Data Engineer

**[Chuẩn bị AI Thực chiến VinUni](vinuni/README.md)** · Làm [bài tự kiểm 45 phút](vinuni/01_self_assessment.md) để chọn phần cần ôn. Có lịch 7 ngày cho đầu vào và 8 tuần để đi từ toán tới demo AI cho DE.

**Một khách hỏi “Mặt hàng này dễ bị trả không, và nếu trả thì áp dụng điều khoản nào?”** Hai vế cần hai nguồn bằng chứng. Nhóm vận hành có thể dùng mô hình dự đoán để ưu tiên kiểm tra. Bộ phận hỗ trợ phải dựa vào phiên bản chính sách áp dụng cho đơn. Nếu khách hỏi số lần trả đã ghi nhận, cần truy vấn số liệu đã đối soát.

| Câu hỏi | Đường đi ngắn nhất | Đầu ra cần kiểm |
| --- | --- | --- |
| Đã xảy ra chuyện gì? | SQL trên mart đã công bố | Tập khóa, tử số, mẫu số và kỳ đủ dữ liệu |
| Điều gì có thể xảy ra? | Quy tắc nền, rồi ML nếu tăng giá trị quyết định | Điểm xếp hạng, xác suất hoặc số lượng kèm thời điểm và phiên bản |
| Quy định nào áp dụng? | Tra cứu tài liệu đúng quyền, có thể dùng RAG để diễn giải | Đoạn nguồn, hiệu lực, trích dẫn và điều chưa biết |
| Cần phối hợp nhiều bước? | Workflow cố định hoặc agent chọn từ công cụ đã cấp | Hành động hợp lệ, dấu vết, chi phí và điều kiện dừng |

## Phân biệt các khái niệm nền

**AI** là phạm vi rộng các hệ thống thực hiện nhiệm vụ như nhận dạng, dự đoán, lập kế hoạch hay sinh nội dung. **Machine learning (ML)** là cách học quy luật từ dữ liệu. **Deep learning** dùng mạng nơ-ron nhiều tầng. **Generative AI** chỉ nhóm ứng dụng tạo nội dung mới, chẳng hạn mô hình ngôn ngữ lớn (LLM) sinh văn bản. Một ứng dụng có thể kết hợp quy tắc cố định, ML dự đoán và LLM.

Theo một booking qua các bước sẽ thấy rõ việc DE phải giữ lại.

| Khái niệm | Ví dụ | Việc DE cần bảo đảm |
| --- | --- | --- |
| Mẫu và grain | Một booking tại thời điểm chấm T | Một khóa mẫu duy nhất kể cả khi có nhiều lần thanh toán |
| Feature, ký hiệu X cho cả tập | Số ngày chờ, kênh đặt, số lần hủy trước T | Chỉ dùng dữ liệu có thể đọc tại T |
| Label, ký hiệu y | Booking có hủy trước lúc nhận phòng hay không | Đủ thời gian quan sát và đủ nguồn để chốt kết quả |
| Training | Học quan hệ giữa X và y từ lịch sử | Tái tạo được tập huấn luyện và phép biến đổi |
| Inference | Áp mô hình đã học cho booking mới | Ghi mốc T, phiên bản, kết quả và trạng thái dữ liệu |
| Feedback | Đối chiếu dự đoán cũ với kết quả thật | Ghép đúng lượt chấm sau khi nhãn đã đủ tuổi |

DE chịu trách nhiệm về dữ liệu đến đúng nơi, đúng lúc và tái lập được. Người phát triển mô hình kiểm lựa chọn thuật toán, sai số và giới hạn. Chủ nghiệp vụ quyết định hành động, chi phí chấp nhận được và cách đo tác động. Dù một người kiêm cả ba vai trò, vẫn cần tách ba loại bằng chứng này.

Trước khi dùng xác suất hủy để ra quyết định, xem [vì sao nền tảng và khách sạn cùng nhìn một booking nhưng dùng hai lịch khác nhau](../00_Business_And_Insight/cases/same_data_different_decisions.md). Chốt đúng mốc nghiệp vụ trước khi dựng nhãn.

## Bản đồ kiến thức

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  P["01a · Python, OOP, cấu trúc dữ liệu, Git"] --> D["01c · SQL, NumPy, pandas và dữ liệu có kiểu"]
  M["01b · Vector, xác suất và thống kê"] --> D
  D --> L["02 · Học máy và đánh giá"]
  D --> F["03 · Feature, label và thời gian"]
  L --> N["04 · Mạng nơ-ron và embedding"]
  L --> S["05 · Batch, API và MLOps"]
  F --> S
  N --> R["06 · LLM và RAG"]
  S --> A["07 · Agent và công cụ chỉ đọc"]
  R --> A
  A --> C["Case · trợ lý phân tích có dẫn chứng"]
  S --> V["Kiểm tra trước và sau phát hành"]
  C --> V
  V -.-> F
  V -.-> R
```

## Đọc theo mức cần dùng

| Phần | Câu hỏi cần trả lời | Bằng chứng đầu ra |
| --- | --- | --- |
| [01 · Lập trình, toán và dữ liệu](manual/01_programming_math_and_data.md) | Một dòng dữ liệu biến thành vector thế nào? | Khóa, shape, kiểu, thứ tự cột và phân phối |
| [02 · Nền tảng ML](manual/02_ml_and_evaluation.md) | Cần dự báo số, phân loại hay xếp hạng? | Baseline, sai số và quyết định theo năng lực xử lý |
| [03 · Dataset và feature](manual/03_features_labels_and_time.md) | Lúc dự đoán đã biết gì và khi nào có nhãn? | SQL tái tạo lịch sử, kiểm leakage và parity |
| [04 · Deep learning](manual/04_deep_learning_and_embeddings.md) | Đưa ảnh, chuỗi và văn bản vào mô hình ra sao? | Tensor, token, embedding và phiên bản |
| [05 · Backend và triển khai](manual/05_serving_and_mlops.md) | Đưa model vào sử dụng và phục hồi khi sai thế nào? | Hợp đồng API, bản phát hành, drift và rollback |
| [06 · Generative AI và RAG](manual/06_rag_pipeline.md) | Làm sao tìm đúng tài liệu còn hiệu lực? | Kho đoạn văn có quyền, chỉ mục và bộ kiểm truy xuất |
| [07 · Agent và MCP](manual/07_agents_and_mcp.md) | Khi nào cho mô hình gọi công cụ? | Phạm vi quyền, luồng gọi, giới hạn và đánh giá |
| [08 · Mạng nơ-ron và attention](manual/08_neural_networks_and_attention.md) | Mạng học và kết hợp thông tin giữa các token ra sao? | Tính một hàng attention và kiểm tác dụng của mask |

## Toán nền tảng qua các quyết định của DE

1. [Logic, tỷ lệ và hàm số](manual/math/00_logic_functions.md) · Khi nào được công bố một lô dữ liệu?
2. [Vector và ma trận](manual/math/01_vectors_matrices.md) · Đảo thứ tự cột có thể làm sai dự đoán ra sao?
3. [Xác suất và Bayes](manual/math/02_probability_bayes.md) · Bao nhiêu cảnh báo thực sự là lỗi?
4. [Thống kê và độ bất định](manual/math/03_statistics.md) · Nên tính số mẫu theo dòng hay theo kỳ?
5. [Đạo hàm và gradient](manual/math/04_gradients.md) · Mô hình học từ một lần dự báo sai như thế nào?

**Core DE → ML.** Đọc 01, 02, 03 rồi 05. Có thể bắt đầu bằng SQL, một bảng feature theo ngày và một lần chấm điểm theo lô. Đọc thêm [Feast](../04_Data_Processing/07_Feast/manual/README.md) khi cần chia sẻ feature hoặc truy xuất trực tuyến.

**Core DE → GenAI.** Đọc 01, 04, 06 rồi 07. Dùng phần 05 để thiết kế API và vận hành. Có thể dùng mô hình đã huấn luyện sẵn. Phần DE quan trọng nhất là kiểm soát dữ liệu đưa vào ngữ cảnh, quyền truy cập và bằng chứng đi ra.

## Đọc kiến trúc thật rồi thử suy luận trên ví dụ nhỏ

- [Bốn bài toán tham khảo](cases/01_platform_comparison.md) nối ví điện tử, khách sạn, thương mại đa kênh và trợ lý phân tích với tài liệu hoặc mã nguồn cụ thể.
- [Trợ lý phân tích laptop](cases/02_laptop_assistant.md) dùng dữ liệu giả lập để nối SQL, dự đoán, tìm tài liệu và kiểm câu trả lời. Đây là phương án thiết kế riêng.
- [Dự báo lô trễ trước 07:00](cases/03_pipeline_delay.md) dựng dữ liệu đúng thời điểm và so hồi quy logistic với một ngưỡng theo phút.
- [Trợ lý ca trực](cases/04_incident_assistant.md) tìm hướng dẫn xử lý sự cố, kiểm quyền đọc và từ chối trả lời khi thiếu bằng chứng.

[Trở về lộ trình](../DE_Hub/README.md) · [Thư viện DE](../README.md)
