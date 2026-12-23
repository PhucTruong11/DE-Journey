# Toán 00 · Logic, tỷ lệ, hàm số và logarit

**Một báo cáo đúng hạn có chắc dữ liệu đúng?** Bắt đầu bằng việc chuyển câu nói thành điều kiện có thể kiểm. Đây cũng là cách đọc đề trước khi viết Python hoặc SQL.

## Điều kiện cần và đủ

Gọi A là “đủ tệp”, B là “khớp tổng”, C là “có lỗi nghiêm trọng”. Theo quy tắc minh họa, lô được phép công bố khi $A \land B \land \neg C$. Đọc lần lượt là “và”, “hoặc” với ký hiệu $\lor$, “phủ định” với $\neg$.

| A | B | C | Quyết định |
| --- | --- | --- | --- |
| Đúng | Đúng | Sai | Công bố |
| Đúng | Đúng | Đúng | Chặn |
| Sai | Đúng | Sai | Chặn dù tổng khớp |

Theo De Morgan, điều kiện chặn là $\neg A \lor \neg B \lor C$. Chỉ một lỗi là đủ. Nếu có quy tắc “đã công bố thì đủ tệp”, quan sát thấy đủ tệp chưa chứng minh đã công bố. Muốn bác bỏ quy tắc, tìm một lô đã công bố mà thiếu tệp.

**Bẫy dữ liệu.** Logic hai giá trị ở trên giả định đã biết A, B, C. Trong SQL, `SELECT NOT (NULL = 1)` vẫn trả về NULL vì kết quả so sánh chưa xác định. Đặt riêng trạng thái chưa kiểm. Nếu quy tắc đòi bằng chứng đạt, chỉ cho qua khi cả ba giá trị đã xác nhận.

## Tập hợp và đếm

Trong 100 lô, 18 lô thiếu tệp, 12 lô trễ, 5 lô vừa thiếu vừa trễ. Tập hợp dùng khóa lô, mỗi lô xuất hiện một lần.

- Có ít nhất một vấn đề ở $18 + 12 - 5 = 25$ lô. Phép trừ sửa phần đã đếm hai lần.
- Có đúng một vấn đề ở $18 + 12 - 2\times5 = 20$ lô.
- Có 75 lô không gặp hai vấn đề này. Chưa thể suy ra 75 lô đều đạt mọi điều kiện chất lượng.

Nếu chọn 2 trong 5 lô để kiểm, có $5\times4=20$ cách khi có thứ tự. Khi chỉ quan tâm cặp lô, mỗi cặp bị đếm hai lần nên còn 10. Tổng quát, $\binom{n}{k}=n!/(k!(n-k)!)$ với $0\le k\le n$ và $0!=1$.

## Tỷ lệ và hàm số

Tỷ lệ lỗi từ 4% lên 5% là tăng **1 điểm phần trăm** hay **25% tương đối**. Nếu kỳ đầu có 4/100, kỳ sau 50/1.000 thì cả kỳ có 54/1.100 ≈ 4,91%. Trung bình hai tỷ lệ là 4,5%, phù hợp khi mỗi kỳ có cùng trọng số. Hỏi người dùng đang chọn ngẫu nhiên một kỳ hay một bản ghi.

Một hàm biến đầu vào thành đầu ra. Ví dụ thời gian xử lý $t(x)=3+0{,}5x$ phút, x tính theo nghìn dòng. Khi x bằng 4, thời gian là 5 phút. Để xong trong 8 phút, giải $3+0{,}5x\le8$, được $x\le10$. Hệ số 3 là chi phí khởi động, 0,5 là độ dốc. Nếu chuyển x sang số dòng, độ dốc phải chia 1.000.

## Mũ, logarit và tổng

$2^3=8$ nên $\log_2 8=3$. Log trả lời “cần bao nhiêu lần nhân”. Một hàng đợi bắt đầu ở 500 rồi gấp đôi sau mỗi 10 phút sẽ chạm 4.000 sau 30 phút nếu quy luật không đổi.

- $\ln x$ là log cơ số e, chỉ xác định với $x>0$ trên số thực. $\ln(ab)=\ln a+\ln b$. Vì thế có thể cộng log xác suất thay vì nhân nhiều số rất nhỏ.
- $\ln(1+x)$ dùng được tại x = 0, giúp nén đuôi phải của số lượt truy cập. Giá trị thiếu vẫn phải biểu diễn riêng. Không tự động áp dụng cho số tiền hoàn có thể âm.
- $\sum_{i=1}^n x_i$ nghĩa là cộng từ phần tử 1 đến n. Chia tổng cho n cho trung bình khi $n>0$. Ký hiệu này sẽ xuất hiện trong hàm mất mát.

## Tự thử

Một lô có 3 lần retry sau lần đầu. Trước mỗi retry chờ 2, 4 rồi 8 giây. Mỗi lần gọi mất đúng 3 giây. Ngân sách 25 giây có đủ nếu lần cuối mới thành công?

<details>
<summary>Đối chiếu cách đếm</summary>

Có 4 lần gọi và 3 lần chờ. Tổng $4\times3+2+4+8=26$ giây. Thiếu 1 giây ngay cả khi bỏ qua hàng đợi. Tách số lần thử và số lần thử lại trước khi viết vòng lặp.

</details>

[Đọc tiếp · Vector và ma trận](01_vectors_matrices.md) · [Lộ trình tự học](../../vinuni/README.md)
