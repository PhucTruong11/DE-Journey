# MoMo · Có thể chốt doanh số lúc 07:00?

[Đề và nguồn tham khảo Q73–Q80](../01_momo.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** Bộ phận vận hành muốn thấy thanh toán trong hai phút. Kế toán cần bảng doanh số ròng theo đối tác trước 07:00 hôm sau. Một khoản hoàn có thể về trễ ba ngày. Vẽ từ nguồn đến hai màn hình. Đặt logic đối soát ở đâu?

**Khi ứng viên hỏi lại**, cho biết ngày theo giờ Việt Nam, kỳ kế toán theo ngày ghi sổ của từng bút toán, chỉ có VND. Sổ giao dịch nội bộ xác nhận số đã ghi. Tệp đối tác xác nhận số đối tác ghi nhận. Mỗi lần sửa có version tăng và chứa đầy đủ giá trị thay thế.

<details>
<summary>Mở sơ đồ và cách thuyết trình</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Callback đối tác"] --> B["Kafka · giữ từng lần nhận"]
  B --> C["Xử lý theo payment_id"]
  C --> D["Bảng trạng thái tạm · dưới 2 phút"]
  E["Sổ giao dịch"] --> F["Raw · lô và phiên nguồn"]
  G["File đối tác"] --> F
  B --> F
  F --> H["dbt · chuẩn hóa từng bút toán"]
  H --> I{"Đủ nguồn và khớp theo khóa?"}
  I -->|Có| J["Mart theo đối tác và ngày ghi sổ"]
  I -->|Không| K["Danh sách lệch và phiên tốt gần nhất"]
```

**Nói trong 60 giây.** “Em tách trạng thái khách vừa nhìn thấy khỏi số kế toán đã đối soát. Khi callback của P1 lặp, em vẫn giữ từng lần nhận để điều tra. Bảng trạng thái chỉ đổi khi có phiên hợp lệ. Kế toán cần từng bút toán thu và hoàn, mỗi bút toán có khóa riêng. Em chỉ chuyển báo cáo sang lô mới sau khi khớp hai phía theo đối tác, mã bút toán và tiền tệ.”

Nếu P1 thu 100 ngày 1 và hoàn 20 ngày 3, báo cáo theo ngày ghi sổ cho +100 rồi −20. Báo cáo theo ngày bán có thể điều chỉnh ngày 1 về 80. Gắn nhãn riêng cho hai chỉ số. Tệp đối tác và sổ nội bộ là hai phía để so, cộng cả hai sẽ nhân đôi tiền.

**Vì sao chọn stack?** Kafka hữu ích khi cần lưu và phát lại sự kiện cho nhiều bên. Nếu nguồn ít và ghi thẳng vào bảng có khóa duy nhất đáp ứng hai phút, thử kiến trúc đơn giản đó trước. Kho SQL chạy phép so theo lô, dbt quản lý model và test, Airflow chờ đủ tệp rồi điều phối kiểm tra và chuyển phiên.

</details>

## Vòng 2 · System design và sự cố · 25 phút

**Đổi giả định.** 06:35 mới nhận đủ tệp. Còn 3,6 triệu dòng chưa xử lý, nguồn vẫn thêm 1.000 dòng/s. Đích xử lý được 3.500 dòng/s. Cần 5 phút cuối để kiểm và phát hành. Bạn có hứa kịp 07:00 không?

<details>
<summary>Tính hai phương án và quyết định</summary>

Hỏi ngay 1.000 dòng/s có tranh cùng tài nguyên và có thuộc kỳ bắt buộc hay không.

- Nếu cùng hàng đợi và phải bắt kịp, tốc độ giảm tồn là 2.500/s. Cần 1.440 giây = 24 phút, cộng 5 phút thành 07:04. Muốn kịp cần tối thiểu 4.000/s trong 20 phút, chưa tính biên dự phòng.
- Nếu cố định kỳ đã đóng và dành trọn 3.500/s cho nó, cần khoảng 17 phút 9 giây. Cộng kiểm cuối có thể xong 06:57:09. Chỉ chọn khi tách được tải mới mà vẫn giữ cam kết hai phút ở nhánh vận hành và không bỏ bản sửa thuộc kỳ.

**Hỏi sâu.** Dashboard chưa đổi nhưng lệnh công bố timeout. Tra phiên đọc hiện tại, biên nhận và tổng kiểm của lô. Nếu đã đổi, xử lý cache. Nếu chưa rõ, dừng phát hành lại và thông báo thời điểm cập nhật. Theo dõi riêng tuổi callback, số tệp còn thiếu và số bút toán lệch.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Chốt theo thời điểm đã biết

Đầu vào `(entry_id, version, phút_nhận, tiền_có_dấu)` cho một đối tác trong một kỳ. A có (1,2,100), (2,11,90). B có (1,4,−20) lặp hai lần. C có (2,7,40) và (1,8,30). Tính tổng đến hết phút 10 và 12. Mỗi cặp ID và version có nội dung bất biến. Kỳ vọng **120 và 110**.

<details>
<summary>Giải thích trước khi viết và truy vấn DuckDB</summary>

“Em tạo từng ảnh tại cutoff, lọc theo giờ nhận rồi chọn version lớn nhất trong từng ảnh. C đến ngược thứ tự nên giờ nhận chỉ quyết định bản nào được phép nhìn.”

```sql
WITH entries(id, ver, arrived, amount) AS (
  VALUES ('A',1,2,100), ('A',2,11,90), ('B',1,4,-20),
         ('B',1,4,-20), ('C',2,7,40), ('C',1,8,30)
), cuts(t) AS (VALUES (10),(12)),
chosen AS (
  SELECT c.t, e.id, e.amount
  FROM cuts c JOIN entries e ON e.arrived <= c.t
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY c.t, e.id ORDER BY e.ver DESC, e.arrived
  ) = 1
)
SELECT t, SUM(amount) AS net FROM chosen GROUP BY t ORDER BY t
```

Thử thêm A phiên 3 nhận phút 12, giá trị 0. Tổng mới là 120 và 20. Với hàng nghìn mốc, cân nhắc lưu khoảng hiệu lực của phiên thắng thay vì nhân bản theo từng cutoff. Tách riêng trường hợp chưa có dữ liệu để tránh báo nhầm 0.

</details>

### Python · 18 phút · Đối soát từng khóa

Hai phía đã có một giá trị nguyên cho mỗi mã. Với sổ `{"A":100,"B":0,"C":30}` và đối tác `{"A":90,"C":30,"D":0}`, trả các mã khác nhau và cả hai giá trị. Dùng `None` cho phía thiếu. Kết quả phải phân biệt khoản 0 với khoản chưa thấy.

<details>
<summary>Lời giải, test và phản biện</summary>

```python
def reconcile(book: dict[str, int], partner: dict[str, int]) -> dict:
    """Giữ hai phía của từng khoản lệch, kể cả khoản có giá trị 0."""
    return {
        key: (book.get(key), partner.get(key))
        for key in book.keys() | partner.keys()
        if book.get(key) != partner.get(key)
    }


assert reconcile({"A": 100, "B": 0, "C": 30}, {"A": 90, "C": 30, "D": 0}) == {
    "A": (100, 90), "B": (0, None), "D": (None, 0)
}
assert reconcile({"A": 0}, {"A": 0}) == {}
assert reconcile({}, {}) == {}
```

Trung bình O(n + m) thời gian và bộ nhớ. Nếu file vượt RAM, sắp xếp ngoài theo khóa rồi duyệt song song. Kiểm trùng trước khi chuyển thành dict vì phép tạo dict có thể ghi đè bản cũ.

</details>

**Câu chốt.** Nếu hai phía cùng tổng nhưng có mã lệch, em giữ phiên đã kiểm, giao danh sách lệch cho người phụ trách và chỉ phát hành khi có kết quả xử lý theo quy tắc đã duyệt.

[Chọn case khác](README.md) · [Ôn câu hỏi theo kỹ năng](../../README.md)
