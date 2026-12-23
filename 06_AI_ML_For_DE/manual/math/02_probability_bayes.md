# Toán 02 · Bayes và cái giá của cảnh báo nhầm

**Một bộ phát hiện bắt được 90% số lô lỗi. Khi chuông reo, xác suất lô thực sự lỗi có phải 90%?** Câu này kiểm tra việc chọn đúng mẫu số. Chốt cùng tập lô đã đủ thời gian xác định kết quả, mỗi lô chỉ được chấm một lần.

## Đi từ số đếm

Trong 10.000 lô đã kiểm, 100 lô lỗi. Hệ thống báo 90 lô lỗi và báo nhầm 495 trong 9.900 lô bình thường.

| Kết quả quan sát | Lỗi D | Bình thường | Tổng |
| --- | ---: | ---: | ---: |
| Cảnh báo A | 90 | 495 | 585 |
| Không cảnh báo | 10 | 9.405 | 9.415 |
| Tổng | 100 | 9.900 | 10.000 |

- Xác suất lỗi ban đầu $P(D)=100/10000=1\%$.
- Xác suất **đồng thời** báo và lỗi $P(A\cap D)=90/10000$.
- Trong số lô lỗi, tỷ lệ được báo $P(A\mid D)=90/100=90\%$. Đây là recall.
- Trong số lô bình thường, tỷ lệ bị báo $P(A\mid \neg D)=495/9900=5\%$.
- Trong số lô bị báo, tỷ lệ thật sự lỗi $P(D\mid A)=90/585\approx15.38\%$. Đây là precision.

Ta tính cùng một giao theo hai cách, $P(A\cap D)=P(A\mid D)P(D)=P(D\mid A)P(A)$. Chia cho xác suất báo khi nó dương sẽ có công thức Bayes.

$$
P(D\mid A)=\frac{P(A\mid D)P(D)}
{P(A\mid D)P(D)+P(A\mid\neg D)P(\neg D)}
$$

Nếu tỷ lệ lỗi tăng lên 10% còn hai xác suất phát hiện và báo nhầm có điều kiện giữ nguyên, precision tăng lên $0.09/(0.09+0.045)=2/3$. So model ở hai thời kỳ phải báo cả tỷ lệ lỗi nền.

## Từ một lô tới cả ngày

Một biến ngẫu nhiên $Y$ bằng 1 nếu trễ, 0 nếu đúng hạn. Gọi p là xác suất trễ. Kỳ vọng $E[Y]=p$, phương sai $Var(Y)=p(1-p)$. Một lần thử như vậy là Bernoulli.

Với 10 lô độc lập cùng p = 0,1, tổng số lô trễ theo phân phối nhị thức. Xác suất đúng k lô trễ là $\binom{10}{k}p^k(1-p)^{10-k}$. Kỳ vọng là 1 nhưng xác suất ít nhất một lô trễ chỉ là $1-0.9^{10}\approx65.13\%$.

Nếu cả 10 lô phụ thuộc cùng một dịch vụ và luôn hỏng cùng nhau với xác suất 0,1 thì kỳ vọng vẫn là 1, còn xác suất có lô trễ là 10%. Cộng kỳ vọng không đòi độc lập. Nhân xác suất biên để tính đồng thời thì phải xét độc lập.

## Chọn hành động

Giả sử bỏ sót một lô lỗi tốn 20 điểm và báo nhầm tốn 2. Hai quyết định đúng có chi phí 0. Mỗi lô được đánh giá độc lập, chưa giới hạn nhân lực.

- Báo có chi phí kỳ vọng $2(1-p)$.
- Im lặng có chi phí kỳ vọng $20p$.
- Nên báo khi $p>2/22\approx9.09\%$ với p là xác suất lỗi đã hiệu chỉnh. Khi hòa cần quy ước trước.

Trong bảng trên, tổng phạt của bộ cảnh báo là $495\times2+10\times20=1190$, so với 2.000 nếu luôn im lặng. Kết quả này phụ thuộc giả định chi phí. Nếu chỉ xử lý được 20 lô, cần xếp theo lợi ích kỳ vọng, ghi phần chưa xử lý và đo lại.

## Tự thử

Nếu đội trực chỉ gắn nhãn cho các lô đã cảnh báo thì có tính được recall không? Nếu toàn bộ cảnh báo đều được xác minh thì tính được gì?

<details>
<summary>Đối chiếu</summary>

Tính được precision trên nhóm cảnh báo. Số lô lỗi bị bỏ sót ngoài nhóm còn chưa biết. Cần nhãn từ nguồn kết quả độc lập hoặc kiểm mẫu ngẫu nhiên các lô không báo, ghi xác suất được chọn và điều chỉnh khi ước lượng. Đừng mặc định chưa kiểm là bình thường.

</details>

[Seeing Theory · xác suất](https://seeing-theory.brown.edu/basic-probability/index.html) · [Google ML Crash Course · precision và recall](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall) · [Tiếp theo · Thống kê](03_statistics.md) · [Lộ trình](../../vinuni/README.md)
