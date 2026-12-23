# 04 · Deep learning, Transformer và embedding

Đọc [vector và ma trận](math/01_vectors_matrices.md) nếu cần ôn phép tính cosine. Đọc tiếp [mạng nơ-ron và attention](08_neural_networks_and_attention.md) để tính thử trọng số giữa các token.

**Câu hỏi của DE.** Một phiên truy cập là chuỗi sự kiện, một tài liệu có nhiều đoạn, một sản phẩm có nhiều ảnh. Phải tổ chức đầu vào thế nào để mô hình nhận đúng đối tượng, thứ tự và phần có nghĩa?

## Từ một phép tính đến mạng nơ-ron

Một neuron tính tổng có trọng số cộng bias, sau đó áp hàm kích hoạt. Ví dụ `ReLU(z) = max(0,z)`. Ghép các tầng tuyến tính liên tiếp mà không có phi tuyến vẫn cho một ánh xạ affine. Hàm kích hoạt giúp mạng biểu diễn quan hệ phức tạp hơn. Tầng đầu ra, hàm mất mát và cách lấy quyết định phải khớp [mục tiêu học](02_ml_and_evaluation.md).

Trong huấn luyện, một batch đi qua mạng để tạo dự đoán, tính loss, truyền ngược gradient rồi cập nhật trọng số. Một epoch thường tương ứng một lượt qua tập train. Khi suy luận, dùng trọng số đã chọn để sinh kết quả. Dữ liệu bị lặp do retry ở bộ đọc có thể khiến một số nhóm được học nhiều lần hơn dự tính.

| Kiểu dữ liệu | Cơ chế nên nắm | Hợp đồng DE |
| --- | --- | --- |
| Bảng | Mạng truyền thẳng (MLP) đi qua các tầng đặc trưng | Thứ tự cột, scale, nhóm mới, shape `[batch, features]` |
| Ảnh | CNN dùng cùng bộ lọc ở nhiều vùng ảnh để nhận mẫu cục bộ | Định dạng, kích thước, thứ tự kênh, quyền sử dụng, ảnh trùng giữa các tập |
| Chuỗi | RNN cập nhật trạng thái sau từng bước, LSTM dùng các cổng để điều tiết việc nhớ | Entity, thứ tự thật, cách reset trạng thái giữa hai phiên, sự kiện đến trễ |
| Văn bản hoặc chuỗi dài | Transformer dùng attention để kết hợp thông tin giữa các vị trí | Tokenizer, vị trí, độ dài, mask và phiên bản văn bản |

## Từ văn bản tới LLM

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  D["Đoạn văn đã kiểm quyền"] --> T["Tokenizer thành dãy ID"]
  T --> E["Vector token và vị trí"]
  E --> H["Các tầng Transformer"]
  H --> P["Tổng hợp thành vector để tìm kiếm"]
  H --> G["Phân phối token kế tiếp để sinh văn bản"]
```

Hai nhánh thể hiện hai mục đích. Có thể dùng hai mô hình riêng. Token có thể là cả từ hoặc một phần của từ. Tách bằng dấu cách không cho biết số token mà một mô hình cụ thể nhận.

- Trong self-attention, mỗi vị trí tạo query, key và value. Độ khớp query với các key được chuẩn hóa thành trọng số để trộn các value. Thông tin vị trí giúp mô hình dùng thứ tự. Mặt nạ nhân quả chặn nhìn trước trong dự đoán token tiếp theo.
- Với 32 câu đệm đến 128 token, ma trận ID có shape `[32,128]`. Nếu mỗi token có 384 chiều, biểu diễn ẩn có shape `[32,128,384]`. Pooling có thể đưa về `[32,384]` để tìm kiếm, cần xử lý đúng phần đệm theo mô hình. Các kích thước này là ví dụ.
- Với attention đầy đủ, số cặp vị trí tăng theo bình phương chiều dài. Tăng từ 128 lên 256 token làm số cặp tăng bốn lần. Đo độ dài thật, tỷ lệ padding và chi phí trước khi tăng giới hạn. Tổng thời gian chạy còn phụ thuộc nhiều thành phần.

## Embedding và phép tìm gần

Embedding ánh xạ đầu vào sang vector. Cosine là tích vô hướng chia tích độ dài hai vector. Với truy vấn `q = [1,0]`, đoạn A có vector `[3,4]` cho cosine 0,6. Đoạn B `[1,0]` cho cosine 1. Nếu chỉ dùng tích vô hướng, A có điểm 3 và B có điểm 1. Cùng vector, hai cách đo có thể đảo thứ hạng. Vector rỗng, sai chiều, vô hạn hay độ dài bằng 0 cần được xử lý trước khi tính cosine.

Khóa phiên bản cần chứa model embedding, quy tắc chuẩn hóa, cách tạo vector câu hỏi và tài liệu, số chiều và phép đo. Hai model cùng 384 chiều vẫn có thể sinh ra hai không gian khác nhau. Khi đổi model, dựng chỉ mục riêng và đối chiếu kết quả trên cùng bộ câu hỏi. Không dùng độ tương đồng làm độ tin cậy của một khẳng định.

**Chọn cách cải thiện.** Nếu thiếu quy định mới, kiểm kho tài liệu và truy xuất. Nếu câu trả lời sai cấu trúc, kiểm prompt, ví dụ và hợp đồng đầu ra. Nếu cần học hành vi lặp lại, cân nhắc tinh chỉnh trên dữ liệu được phép sau khi có bộ đánh giá độc lập. Quyền truy cập và độ mới vẫn do hệ thống dữ liệu bảo đảm.

Tham khảo [neuron và tầng ẩn](https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers), [không gian embedding](https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space), [Transformer](https://developers.google.com/machine-learning/crash-course/llm/transformers) và các chương CNN, RNN trong [Dive into Deep Learning](https://d2l.ai/).

[Tiếp theo · Backend và triển khai](05_serving_and_mlops.md) · [Đi tới RAG](06_rag_pipeline.md) · [Mục lục](../README.md)
