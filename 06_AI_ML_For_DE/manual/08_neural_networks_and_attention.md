# 08 · Từ một nơ-ron tới attention trong Transformer

[Ôn vector](math/01_vectors_matrices.md) · [Ôn đạo hàm](math/04_gradients.md) · [Đầu vào ảnh, chuỗi và văn bản](04_deep_learning_and_embeddings.md)

## Vì sao cần lớp ẩn?

Một lớp tuyến tính biến x thành $Wx+b$. Ghép hai lớp như vậy vẫn bằng $W_2W_1x+(W_2b_1+b_2)$, tương đương một lớp tuyến tính có hệ số chặn. Thêm ReLU, $h=\max(0,z)$, cho phép thay đổi độ dốc theo vùng đầu vào.

Ví dụ hai hệ thống A và B cùng gửi cờ hoàn tất. Ta muốn phát hiện **đúng một bên xong**. Với đầu vào nhị phân a, b, hai nơ-ron có thể tính $h_1=\max(0,a-b)$ và $h_2=\max(0,b-a)$. Tổng hai đầu ra bằng 1 với (1,0), (0,1) và bằng 0 với (0,0), (1,1). Một đường thẳng không thể chia đúng hai nhóm chéo này. Trong pipeline thật, phép so sánh hai cờ đã biết có thể viết trực tiếp bằng quy tắc.

## Một lần lan truyền ngược

Cho một đặc trưng $x=2$, trọng số lớp ẩn $w=1$, hệ số chặn $b=-1$. Khi đó $z=wx+b=1$, $h=\max(0,z)=1$. Đầu ra $\hat y=vh$ với $v=3$. Nhãn y = 1 và $L=(\hat y-y)^2/2=2$.

| Đi ngược từ loss | Phép tính | Kết quả |
| --- | --- | ---: |
| Sai số tại đầu ra | $\hat y-y$ | 2 |
| Gradient của v | $2h$ | 2 |
| Gradient tại h | $2v$ | 6 |
| Gradient tại z | ReLU có độ dốc 1 khi z dương | 6 |
| Gradient của w và b | $6x$ và $6$ | 12 và 6 |

Cùng bước 0,01 cho cả ba tham số, v thành 2,98, w thành 0,88 và b thành −1,06. Lần tính tiếp cho h = 0,70 và đầu ra 2,086. Loss còn khoảng 0,590. Nếu z âm thì nhánh ReLU này truyền gradient bằng 0 với mẫu đó.

## Từ vector token tới ngữ cảnh

Giả sử log có ba token minh họa là “đọc”, “bảng”, “lỗi”. Với mỗi token, tạo ba vector từ đầu vào có thông tin vị trí. Query biểu diễn điều đang tìm, key dùng để tính độ phù hợp và value mang thông tin cần gộp. Một đầu attention tính

$$
A=\operatorname{softmax}\left(\frac{QK^T}{\sqrt{d_k}}+M\right),\qquad H=AV.
$$

Nếu Q và K có shape (3,2), V có shape (3,4) thì ma trận điểm là (3,3), H là (3,4). Chia cho căn bậc hai số chiều key để hạn chế điểm tăng quá mạnh theo chiều dưới giả định thông thường. M là mặt nạ, cho phép giữ các vị trí hợp lệ và loại các vị trí bị che trước khi chuẩn hóa. Softmax biến điểm của từng hàng thành trọng số không âm có tổng 1 khi hàng có ít nhất một vị trí hợp lệ.

**Tính tay một hàng.** Giả sử sau bước chia, ba điểm là $[0,\ln 2,0]$. Lấy mũ được [1,2,1], chia tổng ra [1/4, 1/2, 1/4]. Với ba value vô hướng 2, 4, 10, đầu ra là 5. Che vị trí cuối thì đầu ra thành 10/3.

```python
from math import exp, isclose, log


def attend(scores: list[float], values: list[float]) -> float:
    """Một hàng attention với value vô hướng và chỉ các vị trí được phép."""
    if not scores or len(scores) != len(values):
        raise ValueError("Thiếu vị trí hoặc sai số chiều")
    peak = max(scores)
    weights = [exp(s - peak) for s in scores]
    return sum(w * v for w, v in zip(weights, values)) / sum(weights)


assert isclose(attend([0, log(2), 0], [2, 4, 10]), 5)
assert isclose(attend([0, log(2)], [2, 4]), 10 / 3)
assert isclose(attend([1000, 1000], [1, 3]), 2)
```

Trừ cùng giá trị lớn nhất giữ nguyên tỷ lệ và giảm nguy cơ tràn số. Khi mọi vị trí bị loại, ứng dụng cần xử lý trường hợp thiếu ngữ cảnh. Trọng số attention không phải độ tin cậy của một kết luận nghiệp vụ.

## Một Transformer còn có gì?

- Nhiều đầu attention dùng các phép chiếu khác nhau, sau đó ghép và chiếu kết quả. Lớp feed-forward xử lý từng vị trí. Kết nối tắt cộng tín hiệu đầu vào với đầu ra của nhánh biến đổi, còn normalization giúp kiểm soát thang giá trị.
- Với mô hình sinh tự hồi quy, mỗi vị trí nhìn phần tiền tố được phép, dự đoán phân phối token kế tiếp và học bằng cross-entropy. Khi sinh, token được chọn trở thành một phần đầu vào bước sau. Mô hình embedding có thể dùng ngữ cảnh hai chiều cho cả đoạn.
- Một đoạn tăng từ 512 lên 1.024 token làm số cặp trong attention đầy đủ tăng từ 262.144 lên 1.048.576 mỗi đầu. Đây là số cặp lý thuyết, bộ nhớ thật còn phụ thuộc triển khai. DE nên đo phân phối độ dài, chi phí, tỷ lệ bị cắt và câu trả lời thiếu bằng chứng.

## Tự thử

Trợ lý chỉ đọc được log đến 06:30 nhưng đoạn truy xuất chứa kết luận điều tra lúc 07:15. Mặt nạ nhân quả khi sinh có ngăn được việc dùng thông tin tương lai không?

<details>
<summary>Đối chiếu</summary>

Không. Đoạn 07:15 đã nằm trong phần đầu vào mà mô hình nhìn thấy. Lọc theo thời điểm công bố, quyền và phiên tài liệu trước khi đưa vào ngữ cảnh. Kiểm lại bằng truy vấn lịch sử.

</details>

[Đọc sâu · Dive into Deep Learning, attention và masking](https://d2l.ai/chapter_attention-mechanisms-and-transformers/attention-scoring-functions.html) · [Ứng dụng · Trợ lý ca trực](../cases/04_incident_assistant.md) · [Lộ trình](../vinuni/README.md)
