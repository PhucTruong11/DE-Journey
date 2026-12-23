# Chuẩn bị AI Thực chiến VinUni từ nền Data Engineering

**Bắt đầu hôm nay** bằng [bài tự kiểm 45 phút](01_self_assessment.md). Nếu bạn đã viết được pipeline, hãy dùng chính các câu hỏi về mốc thời gian, số liệu thiếu và cách chạy lại để học toán, huấn luyện và đánh giá AI. Ví dụ xuyên suốt là dự báo lô trễ trước 07:00 và hỗ trợ người trực điều tra nguyên nhân.

## Đối chiếu mục tiêu

Theo [trang AI Thực chiến của VinUni](https://vinuni.edu.vn/aithucchien/) đối chiếu ngày 23/12/2026, quy trình có bước xét hồ sơ và đánh giá năng lực. Nên chuẩn bị suy luận logic, kỹ năng viết chương trình, đọc dữ liệu cơ bản và cách giải quyết tình huống. Trang chương trình mô tả 12 tuần toàn thời gian, gồm 3 tuần nền tảng, 3 tuần chuyên môn và 6 tuần tại doanh nghiệp.

**Tám tuần dưới đây là lịch tự học trước khi tham gia, do thư viện đề xuất.** Thời lượng bài luyện, điểm tự chấm và các chủ đề toán mở rộng không phải cấu trúc đề thi hay chuẩn trúng tuyển do VinUni công bố. Khi có thông báo của đợt ứng tuyển, ưu tiên thông tin dành cho đợt đó.

## Chọn đường theo thời gian còn lại

- **Còn 7 ngày.** Ngày 1 làm bài tự kiểm. Ngày 2 luyện logic và tỷ lệ. Ngày 3 viết lại hàm Python với dữ liệu đảo thứ tự. Ngày 4 làm bài JOIN và mẫu số. Ngày 5 giải thích một cảnh báo sai bằng xác suất. Ngày 6 tập tình huống nhận thiếu nguồn. Ngày 7 làm lại với dữ kiện mới và trình bày một dự án trong 90 giây.
- **Có 8 tuần.** Dành khoảng 5–7 giờ mỗi tuần cho lộ trình bên dưới. Trọng tâm là tự tính, viết code, kiểm đầu ra và giải thích quyết định.
- **Đã vững ML và muốn ứng dụng ngay vào DE.** Bắt đầu từ [lô trễ](../cases/03_pipeline_delay.md) và [trợ lý ca trực](../cases/04_incident_assistant.md). Quay lại phần toán khi chưa giải thích được một phép tính.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  D["Tự kiểm đầu vào"] --> A["Logic, tỷ lệ và hàm số"]
  D --> B["Python, SQL và grain"]
  A --> C["Vector và ma trận"]
  A --> E["Xác suất và thống kê"]
  C --> F["Đạo hàm và gradient"]
  E --> G["Chọn thước đo và ngưỡng"]
  B --> H["Dựng mẫu đúng thời điểm"]
  F --> M["ML dự báo lô trễ"]
  G --> M
  H --> M
  F --> N["Mạng nơ-ron và attention"]
  N --> R["RAG cho người trực"]
  H --> R
  M --> P["Demo và bảo vệ lựa chọn"]
  R --> P
```

## Lộ trình tám tuần

| Tuần | Đọc và làm theo thứ tự | Tự chứng minh đã hiểu |
| --- | --- | --- |
| 1 · Tư duy dữ liệu | [Logic và hàm số](../manual/math/00_logic_functions.md) → [Python, SQL và dữ liệu](../manual/01_programming_math_and_data.md) | Nhận ra sai mẫu số, viết một hàm giữ bản mới nhất, giải thích điều kiện dừng |
| 2 · Đại số tuyến tính | [Vector, ma trận và phép chiếu](../manual/math/01_vectors_matrices.md) → [embedding](../manual/04_deep_learning_and_embeddings.md) | Tính ba điểm bằng tay, dự đoán shape, bắt lỗi đảo cột, phân biệt tích vô hướng với cosine |
| 3 · Xác suất | [Bayes và chi phí](../manual/math/02_probability_bayes.md) → [ML và đánh giá](../manual/02_ml_and_evaluation.md) | Tự dựng bảng nhầm lẫn, giải thích vì sao recall cao nhưng nhiều báo giả |
| 4 · Thống kê | [Phân phối và độ bất định](../manual/math/03_statistics.md) → [thử nghiệm](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) | So hai cách chấm trên cùng kỳ, nêu khi nào số mẫu bị thổi phồng |
| 5 · Học tham số | [Đạo hàm và gradient](../manual/math/04_gradients.md) → [feature và nhãn](../manual/03_features_labels_and_time.md) | Tính một lần cập nhật, kiểm bằng sai phân, loại cột làm lộ tương lai |
| 6 · ML cho vận hành | [Case dự báo trễ](../cases/03_pipeline_delay.md) → [serving và MLOps](../manual/05_serving_and_mlops.md) | Chạy SQL và Python trên dữ liệu giả, so quy tắc với model, giải thích lúc quay lại phương án cũ |
| 7 · Deep learning và GenAI | [Mạng và attention](../manual/08_neural_networks_and_attention.md) → [RAG](../manual/06_rag_pipeline.md) → [agent và MCP](../manual/07_agents_and_mcp.md) | Tính một hàng attention, nêu khác biệt giữa token, embedding và bằng chứng từ nguồn |
| 8 · Sản phẩm AI | [Trợ lý ca trực](../cases/04_incident_assistant.md) → [bảo vệ dự án](../../09_DE_Interview/08_projects.md) | Demo câu có đủ nguồn, câu phải từ chối và một trường hợp kết luận ban đầu sai |

**Một buổi 60 phút.** 10 phút nhớ lại công thức hôm trước, 15 phút tính tay, 20 phút chạy ví dụ rồi thay một giá trị, 10 phút giải thích lỗi có thể xảy ra trong pipeline và 5 phút ghi giới hạn. Các ví dụ mới dùng Python 3.10 trở lên với thư viện chuẩn và SQL DuckDB. Từng khối chạy độc lập với dữ liệu nhỏ, không cần GPU, Docker, token hay tài khoản cloud.

## Khi nào cần học thuật toán nào?

| Câu hỏi | Làm mốc so sánh | Nhánh tiếp theo | Phép kiểm quyết định |
| --- | --- | --- | --- |
| Job còn chạy bao nhiêu phút? | Trung vị các kỳ tương đương trước đó | Hồi quy tuyến tính rồi cây hồi quy khi có tương tác | MAE theo phút và số lần dự báo quá lạc quan sát hạn |
| Lô nào sẽ trễ? | Ngưỡng phút hoặc tỷ lệ thiếu tệp | Logistic rồi cây quyết định nếu quan hệ đổi theo nguồn | Chi phí báo nhầm, bỏ sót và số cảnh báo trong mỗi ca |
| Có nhóm hành vi mới? | Phân nhóm theo domain đã biết | K-means sau chuẩn hóa nếu khoảng cách có ý nghĩa | Độ ổn định qua các kỳ và hành động khác nhau giữa các nhóm |
| Volume có bất thường? | So cùng thứ, cùng giờ bằng trung vị và MAD | Mô hình dự báo theo thời gian nếu còn mùa vụ | Backtest theo thứ tự thời gian, đo số cảnh báo giả trên mỗi nguồn |
| Tài liệu nào giải thích lỗi? | Tra mã lỗi chính xác | Tìm kiếm kết hợp từ khóa và embedding, rồi RAG nếu cần diễn giải | Đúng nguồn trong top K, trích dẫn đúng quyền, từ chối khi thiếu |

**DE phục vụ AI** bằng dữ liệu có nhãn đúng thời điểm, phiên feature, kiểm train và serving, cùng khả năng tái tạo kết quả. **AI phục vụ DE** bằng dự báo trễ, phân loại sự cố, tìm tài liệu và đề xuất test. Quy tắc về khóa, quyền và điều kiện phát hành vẫn cần được thực thi độc lập với dự đoán.

## Chuẩn bị một minh chứng năng lực

Chọn một vấn đề có thể giải thích cho người ngoài kỹ thuật. Dùng một trang Markdown và một demo ngắn. Có thể dùng [trợ lý laptop](../cases/02_laptop_assistant.md) nếu muốn nối với LapLapTech.

1. **Quyết định.** Ai dùng, lúc nào, điều gì xảy ra nếu sai?
2. **Dữ liệu.** Nêu một khóa, giờ biết dữ liệu, giờ chốt nhãn, phạm vi được sử dụng và dữ liệu bị thiếu.
3. **So sánh.** Đặt quy tắc đơn giản và phương án AI trên cùng tập kiểm. Chỉ ra một trường hợp AI không tốt hơn.
4. **Demo.** Một đầu vào bình thường, một bản sửa đến muộn, một yêu cầu thiếu bằng chứng. Nêu điều kiện cần người quyết định.
5. **Giới hạn.** Tách phần đã chạy trên dữ liệu giả, phần quan sát trong dự án có thật và ý tưởng chưa triển khai. Dùng dữ liệu đã được phép, bỏ định danh nhạy cảm và ghi rõ AI đã hỗ trợ bước nào.

**Cách trình bày trong 90 giây.** “Em muốn giúp người trực chọn lô cần kiểm trước giờ giao. Em giữ lại đúng những gì đã biết lúc 06:30 để tránh nhìn trước đáp án. Trên sáu lô kiểm thử giả lập, mô hình và quy tắc đã tối ưu cùng có 6 điểm phạt. Em chọn thử quy tắc trước. Bước tiếp theo là đo trên nhiều tuần và tìm thêm tín hiệu cho trường hợp nguồn đến sớm nhưng xử lý phía sau vẫn trễ.”

## Tài liệu học song song

- [Google Machine Learning Crash Course · kiến thức đầu vào](https://developers.google.com/machine-learning/crash-course/prereqs-and-prework) để rà phần đại số và lập trình.
- [Mathematics for Machine Learning](https://mml-book.github.io/) cho đại số tuyến tính, giải tích vector, xác suất và tối ưu. Đọc từng chương theo điểm vướng.
- [An Introduction to Statistical Learning](https://www.statlearning.com/) cho hồi quy, phân loại, đánh giá lại mẫu và mô hình cây.
- [Dive into Deep Learning · attention](https://d2l.ai/chapter_attention-mechanisms-and-transformers/attention-scoring-functions.html) để đi tiếp sau khi tự tính được softmax.

[Thư viện AI/ML cho DE](../README.md) · [Luyện trả lời về AI, trách nhiệm và dự án](../../09_DE_Interview/09_ml_behavior.md)
