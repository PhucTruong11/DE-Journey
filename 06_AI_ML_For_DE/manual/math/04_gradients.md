# Toán 04 · Đạo hàm, gradient và cách mô hình học

## 1. Đạo hàm đo điều gì?

Hàm $f(w)=w^2$ có độ dốc trung bình từ w tới $w+h$ là $((w+h)^2-w^2)/h=2w+h$. Khi h tiến về 0, đạo hàm là $2w$. Ở w = 3, tăng w một lượng 0,01 làm f tăng xấp xỉ 0,06. Thay trực tiếp được 0,0601.

Nếu có cả w và b, đạo hàm riêng theo w giữ b cố định. **Gradient** gom các đạo hàm riêng thành vector. Dịch tham số một bước nhỏ ngược chiều gradient có thể giảm hàm mất mát. Nếu bước quá lớn, ta có thể đi qua đáy và tăng lỗi.

## 2. Tính tay một lần học

X là số triệu dòng, y là số phút chạy. Hai mẫu là (1,3) và (2,5). Chọn $\hat{y}=wx+b$. Khởi tạo w = b = 0. Lỗi có dấu là $e_i=\hat y_i-y_i$. Dùng sai số bình phương trung bình, ký hiệu MSE.

$$
L=\frac{1}{n}\sum_i e_i^2,\qquad
\frac{\partial L}{\partial w}=\frac{2}{n}\sum_i e_i x_i,\qquad
\frac{\partial L}{\partial b}=\frac{2}{n}\sum_i e_i
$$

Tại sao có x? Dùng quy tắc dây chuyền. Đạo hàm của bình phương theo e là $2e$, đạo hàm của e theo w là x. Nhân hai hệ số, sau đó lấy trung bình.

| Đại lượng | Tính tay |
| --- | --- |
| Sai số ban đầu | −3 và −5 |
| MSE | (9 + 25)/2 = 17 |
| Gradient theo w và b | −13 và −8 |
| Bước học 0,1 | w mới = 1,3 và b mới = 0,8 |
| Dự đoán sau một bước | 2,1 và 3,4 |
| MSE mới | (0,81 + 2,56)/2 = 1,685 |

Cập nhật đồng thời từ cùng bộ tham số cũ. Nếu đơn vị chuyển từ triệu dòng sang dòng, gradient theo w ban đầu lớn gấp một triệu lần. Cần kiểm thang đo và learning rate.

## 3. Tự kiểm bằng sai phân hữu hạn

```python
from math import isclose

data = [(1.0, 3.0), (2.0, 5.0)]


def mse(w: float, b: float) -> float:
    """Tính MSE trên hai quan sát."""
    return sum((w * x + b - y) ** 2 for x, y in data) / len(data)


def gradient(w: float, b: float) -> tuple[float, float]:
    """Tính hai đạo hàm tại cùng bộ tham số."""
    errors = [(x, w * x + b - y) for x, y in data]
    scale = 2 / len(data)
    return scale * sum(x * e for x, e in errors), scale * sum(e for _, e in errors)


h = 1e-5
dw, db = gradient(0, 0)
assert isclose(dw, (mse(h, 0) - mse(-h, 0)) / (2 * h))
assert isclose(db, (mse(0, h) - mse(0, -h)) / (2 * h))
assert isclose(mse(-0.1 * dw, -0.1 * db), 1.685)
assert mse(-dw, -db) > mse(0, 0)
```

Sai phân giúp bắt lỗi dấu và thiếu hệ số. Mỗi chiều phải tính lại loss nên chỉ dùng cho mẫu nhỏ. Khớp hai điểm huấn luyện vẫn chưa chứng minh dự đoán tốt cho ngày mới.

## 4. Đổi từ số phút sang có trễ hay không

Hồi quy logistic giữ $z=w^Tx+b$ rồi dùng sigmoid $p=1/(1+e^{-z})$. Tại z = 0 ta có p = 0,5. Khi nhãn y là 0 hoặc 1, binary cross-entropy cho từng mẫu là

$$
L=-y\ln p-(1-y)\ln(1-p).
$$

Với y = 1, dự đoán 0,9 bị phạt khoảng 0,105 còn 0,1 bị phạt 2,303. Đạo hàm theo z là $p-y$ do đạo hàm sigmoid bằng $p(1-p)$. Khi y = 1 và p = 0,1 thì gradient theo z là −0,9. Bước ngược gradient khuyến khích tăng điểm cho mẫu này.

**Khi mô hình học thuộc.** So loss train và validation qua từng epoch. Train giảm còn validation tăng có thể do quá khớp hoặc giai đoạn sau thay đổi phân phối. Kiểm rò rỉ, phiên dữ liệu và drift trước. Thử ít đặc trưng hơn, dừng sớm hoặc thêm phạt L2 là $\lambda\sum_j w_j^2$ để giảm trọng số quá lớn. Chọn mức phạt trên validation. Giữ test riêng tới cuối.

## Tự thử

Ở ví dụ MSE, nếu dùng bước 1 thì tham số và dự đoán mới ra sao? Khi nào cần MAE?

<details>
<summary>Đối chiếu</summary>

w = 13, b = 8. Dự đoán 21 và 34 phút, MSE = (324 + 841)/2 = 582,5. Giảm bước trước khi tăng số vòng học. MAE tính trung bình độ lớn sai số cùng đơn vị với y, phù hợp khi chi phí gần tuyến tính theo số phút. Nếu một lần trễ dài đặc biệt nghiêm trọng, cần thước đo đuôi hoặc chi phí riêng.

</details>

[Google ML Crash Course · gradient descent](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent) · [Bài tiếp · Mạng nơ-ron và attention](../08_neural_networks_and_attention.md) · [Lộ trình](../../vinuni/README.md)
