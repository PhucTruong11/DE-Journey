# Toán 01 · Từ cột dữ liệu tới vector và ma trận

**Câu hỏi.** Tại 06:30, đội trực muốn biết lô nào có nguy cơ trễ hạn 07:00. Một hàng là một pipeline ở một kỳ chấm, hai cột lần lượt là số đơn vị 10 phút trễ nguồn và số tệp còn thiếu. Hai đặc trưng phải lấy từ thông tin đã có lúc 06:30.

## Một hàng, nhiều hàng, nhiều đầu ra

| Mẫu | Trễ nguồn | Thiếu tệp | Vector |
| --- | ---: | ---: | --- |
| A | 20 phút | 1 | [2, 1] |
| B | 0 phút | 3 | [0, 3] |
| C | 10 phút | 0 | [1, 0] |

Vector là dãy số có thứ tự. Ma trận xếp nhiều vector thành hàng. $X$ có shape $(3,2)$, $w=(0.4,0.8)^T$ có shape $(2,1)$, hệ số chặn $b=-1$. Ký hiệu T phía trên nghĩa là chuyển vị, đổi hàng thành cột.

Với từng hàng, nhân hai thành phần cùng vị trí rồi cộng lại. Đó là tích vô hướng $x\cdot w$. Cộng b một lần cho mỗi hàng.

$$
z_i=\sum_{j=1}^{2} X_{ij}w_j+b
$$

- A được $2\times0.4+1\times0.8-1=0.6$.
- B được $0+3\times0.8-1=1.4$.
- C được $1\times0.4+0-1=-0.6$.

Đây là điểm tuyến tính minh họa. 1,4 không thể đọc là xác suất. Nếu có 4 đầu ra, dùng ma trận W kích thước $(2,4)$. Khi nhân $(3,2)$ với $(2,4)$, chiều chung 2 bị cộng lại, còn $(3,4)$. Phép nhân theo từng phần tử không thực hiện bước cộng đó.

**Lỗi khó phát hiện.** Đảo hai cột của A thành [1,2] làm điểm thành 1,0, shape vẫn đúng. Mỗi phiên mô hình cần kèm tên cột, thứ tự, đơn vị, kiểu và quy tắc điền thiếu. Giữ ID mẫu cùng thứ tự để ghép kết quả về đúng pipeline.

## Khoảng cách và cosine

Khi tìm hướng dẫn xử lý lỗi, giả sử mỗi tài liệu có hai tọa độ đơn giản. Với truy vấn $q=(1,0)$, tài liệu A = (2,0), B = (10,10), tài liệu nào gần hơn?

| Phép đo | A | B | Ý nghĩa |
| --- | ---: | ---: | --- |
| Tích vô hướng với q | 2 | 10 | Độ lớn của vector ảnh hưởng hạng |
| Độ dài $\lVert x\rVert_2=\sqrt{\sum_j x_j^2}$ | 2 | $\sqrt{200}$ | Khoảng cách từ gốc |
| Cosine $q\cdot x / (\lVert q\rVert_2\lVert x\rVert_2)$ | 1 | ≈ 0,707 | So hướng |
| Khoảng cách Euclid $\lVert q-x\rVert_2$ | 1 | $\sqrt{181}$ | Càng nhỏ càng gần |

Khi hai vector đã chuẩn hóa về độ dài 1, bình phương khoảng cách bằng $2-2\cos(q,x)$. Vì thế thứ hạng gần nhất trùng nhau nếu xử lý hòa giống nhau. Vector toàn 0 không có hướng. Cần gắn cờ hoặc dùng cách tìm khác. Chọn phép đo tương thích với cách mô hình embedding được huấn luyện và kiểm trên truy vấn có đáp án.

```python
from math import isclose, sqrt


def dot(x: list[float], y: list[float]) -> float:
    """Tích vô hướng, từ chối sai số chiều."""
    return sum(a * b for a, b in zip(x, y, strict=True))


def cosine(x: list[float], y: list[float]) -> float:
    """Đo độ tương đồng khi cả hai vector có hướng."""
    norm = sqrt(dot(x, x) * dot(y, y))
    if norm == 0:
        raise ValueError("Vector không có hướng")
    return dot(x, y) / norm


rows = [[2, 1], [0, 3], [1, 0]]
assert [round(dot(x, [0.4, 0.8]) - 1, 2) for x in rows] == [0.6, 1.4, -0.6]
assert isclose(cosine([1, 0], [10, 10]), 1 / sqrt(2))
```

## Học sâu thêm khi nào?

**Phụ thuộc tuyến tính.** Hai cột số giây và số phút của cùng khoảng trễ luôn theo tỷ lệ 60. Chúng chỉ mang một chiều thông tin. Nếu hệ số theo phút tăng 60 và hệ số theo giây giảm 1 thì tổng điểm giữ nguyên. Khó giải thích riêng từng hệ số dù dự đoán vẫn tốt.

**Chiếu và PCA.** Chiếu x lên hướng đơn vị u cho tọa độ $x\cdot u$. PCA tìm những hướng vuông góc giữ nhiều phương sai trên dữ liệu đã trừ trung bình. Với điểm (−1,−1), (0,0), (1,1), chiếu lên $(1,1)/\sqrt{2}$ cho $-\sqrt{2},0,\sqrt{2}$, giữ nguyên mọi khoảng cách giữa ba điểm. Hướng nhiều phương sai chưa chắc phân biệt được lỗi hiếm. Học trung bình và hướng chiếu trên train, dùng lại đúng phiên khi chấm.

## Tự thử

Một triệu vector 768 chiều lưu float32 cần bao nhiêu dung lượng? Tăng số chiều lên gấp đôi có chắc tìm tài liệu tốt hơn?

<details>
<summary>Đối chiếu</summary>

$10^6\times768\times4$ byte = 3,072 GB thập phân, chưa tính index, metadata, bản sao và bộ nhớ khi truy vấn. Gấp đôi số chiều tăng gấp đôi vùng giá trị. So khả năng tìm đúng trong top K, độ trễ và chi phí trên cùng bộ truy vấn trước khi đổi.

</details>

[Mathematics for Machine Learning · chương 2–4 và 10](https://mml-book.github.io/) · [Tiếp theo · Xác suất](02_probability_bayes.md) · [Lộ trình](../../vinuni/README.md)
