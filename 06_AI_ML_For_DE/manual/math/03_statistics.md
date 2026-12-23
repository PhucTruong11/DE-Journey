# Toán 03 · Thống kê để biết khi nào nên điều tra

## Từ quan sát tới câu hỏi

Độ trễ năm lô cùng khung giờ là [1, 2, 2, 3, 12] phút. Trung bình 4 phút, trung vị 2 phút. Nếu hỏi một lô điển hình, trung vị hữu ích. Nếu tính tổng số phút chờ của cả năm lô, trung bình nhân số lô cho 20. Khi có giới hạn thời gian, cần xem thêm phần đuôi và số lần vượt hạn.

| x | x trừ trung bình | Bình phương chênh |
| ---: | ---: | ---: |
| 1 | −3 | 9 |
| 2 | −2 | 4 |
| 2 | −2 | 4 |
| 3 | −1 | 1 |
| 12 | 8 | 64 |

Tổng bình phương chênh là 82. Nếu mô tả đúng năm lô này, phương sai là $82/5=16.4$ phút² và độ lệch chuẩn khoảng 4,05 phút. Để ước lượng phương sai tổng thể từ mẫu độc lập cùng phân phối, dùng $s^2=82/(5-1)=20.5$. Mất một bậc tự do do tổng các chênh lệch so với trung bình mẫu luôn bằng 0.

**Phân vị phụ thuộc cách tính.** Với quy tắc hạng gần trên, p95 ở vị trí $\lceil0.95\times5\rceil=5$, bằng 12. Nội suy tuyến tính tại chỉ số $0.95(5-1)=3.8$ tính từ 0 cho $3+0.8(12-3)=10.2$. Cả hai đều rất nhạy với lô cuối. Không lấy trung bình p95 của từng worker làm p95 chung.

## Chuyển thang và chọn mốc so sánh

Chuẩn hóa $z=(x-\mu)/\sigma$ cho biết x cách trung bình bao nhiêu độ lệch chuẩn khi $\sigma>0$. Lô 12 nằm cách trung bình của năm lô khoảng 1,98 độ lệch chuẩn. Đưa chính lô bất thường vào mốc tham chiếu đã kéo cả trung bình lẫn độ lệch lên.

Một lựa chọn ít nhạy với đuôi là MAD, trung vị của khoảng cách tuyệt đối tới trung vị. Với [1,2,2,3,12], các khoảng cách là [1,0,0,1,10], MAD = 1. Soạn quy tắc có kiểm thử cho MAD = 0, chẳng hạn dùng ngưỡng phút nghiệp vụ khi nền thường hằng. Để chấm một lô mới, chỉ dùng lịch sử **trước** mốc chấm và cùng giờ, thứ trong tuần, loại nguồn nếu có mùa vụ.

## Hai biến đi cùng nhau

Hiệp phương sai mẫu là $\sum_i(x_i-\bar{x})(y_i-\bar{y})/(n-1)$. Tương quan Pearson chia đại lượng đó cho $s_x s_y$, cần hai độ lệch chuẩn dương. Nếu số dòng là [1,2,3] triệu, thời lượng là [3,5,7] phút, từng cặp thỏa $y=2x+1$. Tương quan bằng 1. Đổi triệu dòng thành dòng sẽ thay đổi độ dốc nhưng vẫn giữ tương quan.

Có thể cuối tháng vừa có nhiều dữ liệu vừa có nhiều truy vấn tranh tài nguyên. Trước khi kết luận tăng số dòng gây chậm, đối chiếu cùng loại ngày và mức đồng thời. Kiểm đồ thị theo thời gian để nhận ra hai chuỗi cùng xu thế.

## Một phép so trước khi đưa model vào sử dụng

Trên 200 kỳ độc lập, quy tắc cũ và model mới cùng đoán sai 6 kỳ. Có 12 kỳ chỉ quy tắc cũ sai, 4 kỳ chỉ model mới sai. Cả hai cùng đúng 178 kỳ.

1. Tỷ lệ sai cũ là 18/200, mới là 10/200. Giảm 4 điểm phần trăm.
2. Tạo một biến chênh cho từng kỳ bằng lỗi cũ trừ lỗi mới. Có 12 giá trị +1, 4 giá trị −1, còn lại 0. So theo cặp vì hai cách chấm cùng dữ liệu.
3. Độ lệch chuẩn mô tả sự khác biệt giữa các kỳ. Sai số chuẩn $s/\sqrt n$ mô tả độ bất định của trung bình dưới giả định độc lập.

```python
from statistics import mean, stdev


def paired_interval(deltas: list[int]) -> tuple[float, float, float]:
    """Khoảng xấp xỉ 95% cho trung bình chênh, giả sử các cặp độc lập."""
    if len(deltas) < 2:
        raise ValueError("Cần ít nhất hai cặp")
    delta = mean(deltas)
    half = 1.96 * stdev(deltas) / len(deltas) ** 0.5
    return delta, delta - half, delta + half


result = paired_interval([1] * 12 + [-1] * 4 + [0] * 184)
assert [round(v * 100, 2) for v in result] == [4.0, 0.11, 7.89]
```

Đây là khoảng xấp xỉ theo phân phối chuẩn. Nếu lặp lấy mẫu theo cùng thiết kế, tỷ lệ khoảng chứa hiệu ứng thật kỳ vọng xấp xỉ 95% khi điều kiện phù hợp. Chỉ có 16 cặp bất đồng nên cận gần 0 rất nhạy với cách ước lượng. Tránh tuyên bố thắng chỉ từ ví dụ này. Nếu nhiều kỳ cùng sự cố, nên lấy mẫu lại theo ngày hoặc cụm sự cố, giữ cặp cũ và mới cùng nhau. So cả chi phí sai và tải đội trực.

## Tự thử

Một báo cáo có 1.000 dòng từ 10 ngày, mỗi ngày một lần đứt nguồn làm hỏng đồng loạt. Có nên dùng n = 1.000 để ước lượng sai số giữa các ngày?

<details>
<summary>Đối chiếu</summary>

Các dòng cùng ngày phụ thuộc mạnh. Để hỏi về ngày vận hành, gộp theo ngày và kiểm cấu trúc phụ thuộc giữa các ngày. Với chỉ 10 ngày, báo rõ độ bất định và thu thêm chu kỳ trước khi suy rộng.

</details>

[An Introduction to Statistical Learning · resampling](https://www.statlearning.com/) · [Tiếp theo · Đạo hàm](04_gradients.md) · [Lộ trình](../../vinuni/README.md)
