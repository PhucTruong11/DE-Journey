# FPT Software · chuyển dữ liệu cho khách hàng doanh nghiệp

**[Luyện 3 vòng · Kiến trúc, system design, SQL và Python](rounds/03_fpt_software.md)**

[FPT Software DXG Careers](https://fptsoftware.com/pages/dxg-careers) mô tả vai trò Data Engineer tham gia tư vấn và triển khai. [Case study MigSage trong ngành ô tô](https://fptsoftware.com/resource-center/case-studies/20-percent-faster-data-migration-with-migsage-for-an-automotive-manufacturer-in-asia) đề cập hợp nhất dữ liệu chủ từ MISA và CRM để chuyển sang SAP.

**Nguồn ứng viên.** Một [chia sẻ ẩn danh trên Glassdoor tại TP.HCM](https://static.glassdoor.com/Interview/FPT-Software-Data-Engineer-Interview-Questions-EI_IE472026.0%2C12_KO13%2C26.htm) nhắc tới Python và cách Spark xử lý MapReduce. Q92–93 triển khai thêm hai chủ đề này. Đây là lời kể cá nhân. Cả tám đề dưới đây đều được biên soạn mới cho tình huống chuyển dữ liệu giả lập.

## Q89 · Cơ bản

**Khách hàng yêu cầu chuyển “toàn bộ khách hàng đang hoạt động”. Bạn cần họ xác nhận gì trước khi ước lượng?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Xin định nghĩa active tại một ngày cụ thể, hệ thống có thẩm quyền với từng trường, phạm vi công ty con và lịch sử phải giữ. Lấy ví dụ khách chỉ có báo giá, khách còn công nợ và khách đã bị khóa. Ghi lại kết quả mong đợi cho từng trường hợp.

<details>
<summary>Hỏi tiếp — Hai phòng ban không đồng ý?</summary>

Giữ riêng cờ đủ điều kiện bán hàng và cờ cần theo dõi công nợ. Nhờ người chịu trách nhiệm nghiệp vụ duyệt tiêu chí chuyển và trường hợp ngoại lệ.

</details>

</details>

## Q90 · Cơ bản

**CRM và ERP đều có mã 0012, nhưng tên và địa chỉ khác nhau. Bạn thiết kế khóa thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giữ nguyên chuỗi có số 0 ở đầu. Khóa bản nguồn gồm hệ thống, đơn vị và mã. Dùng bảng ánh xạ tới ID đích với căn cứ, phiên và trạng thái phê duyệt. Không hợp nhất chỉ vì trùng mã.

<details>
<summary>Hỏi tiếp — Một khách có nhiều chi nhánh cùng mã số thuế thì sao?</summary>

Thống nhất grain pháp nhân, chi nhánh và địa chỉ giao hàng riêng. Xác định quan hệ cha con để tránh mất địa chỉ khi gộp pháp nhân.

</details>

</details>

## Q91 · Ứng dụng · SQL

**Viết SQL tìm khóa chuyển kho bị mất, dư hoặc sai tiền khi hai bên đều có 3 dòng và tổng 600.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Giả sử hai phía đã có đúng một dòng cho mỗi khóa chung và cùng loại tiền, số tiền bắt buộc có giá trị. Kỳ vọng A lệch +10, B lệch −10, C thiếu, D dư.

```sql
WITH src(k,amt) AS (VALUES ('A',100),('B',200),('C',300)),
dst(k,amt) AS (VALUES ('A',110),('B',190),('D',300))
SELECT COALESCE(s.k,t.k) AS id,
       CASE WHEN s.k IS NULL THEN 'extra'
            WHEN t.k IS NULL THEN 'missing'
            ELSE 'changed' END AS issue,
       t.amt - s.amt AS delta
FROM src s FULL OUTER JOIN dst t ON s.k = t.k
WHERE s.k IS NULL OR t.k IS NULL OR s.amt IS DISTINCT FROM t.amt
ORDER BY id
```

<details>
<summary>Hỏi tiếp — Đích tách mỗi dòng thành nhiều khoản thuế thì sao?</summary>

Đặt một bảng ánh xạ về dòng gốc. Kiểm đủ cấu phần và duy nhất theo mã thành phần trước khi cộng về grain chung. So thuế và giá trước thuế riêng.

</details>

</details>

## Q92 · Ứng dụng

**Python phải kiểm 30 triệu dòng CSV trước khi nạp. Tìm mã trùng giữa các khối đọc mà RAM không đủ chứa toàn bộ khóa bằng cách nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Chuẩn hóa khóa theo hợp đồng, chia file tạm theo hàm băm ổn định trên khóa đầy đủ. Đếm theo khóa thật trong từng nhóm hoặc sắp xếp ngoài bộ nhớ rồi quét tuần tự. Ghi lại nguồn và số dòng để khách tra được.

<details>
<summary>Hỏi tiếp — Một nhóm quá lớn vì một mã rỗng chiếm 40%?</summary>

Kiểm bắt buộc trước khi chia, đếm và cách ly nhóm thiếu khóa theo lý do. Dùng giới hạn dung lượng tạm và so tổng dòng hợp lệ cộng dòng loại với đầu vào.

</details>

</details>

## Q93 · Ứng dụng

**Giải thích map, shuffle và reduce qua bài tính giá bán trung bình cho từng đại lý trên Spark. Vì sao không lấy trung bình các trung bình?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Map lấy đại lý, tổng giá và số quan sát hợp lệ. Gộp từng phần rồi shuffle theo đại lý nếu cần. Reduce cộng tổng và số lượng, cuối cùng chia. Một phân vùng có 1 xe giá 100, phân vùng kia có 9 xe giá 200. Giá trung bình là 190, trung bình hai nhóm ra 150.

<details>
<summary>Hỏi tiếp — Nếu mỗi dòng là một lô với nhiều xe?</summary>

Lấy tổng tiền của các lô chia tổng số xe. Nếu trường giá đã là đơn giá, nhân với số xe trước khi gộp. Xác định quy tắc cho dòng trả hàng và số lượng 0.

</details>

</details>

## Q94 · Chuyên sâu

**Khách cho 2 giờ ngừng hệ thống. Tải ban đầu cần 7 giờ, đối soát cuối 25 phút, chuyển ứng dụng 15 phút. Kế hoạch khả thi không?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tải trước khi dừng từ snapshot nhất quán và thu thay đổi sau mốc. Trong 120 phút còn 80 phút cho phần thay đổi cuối nếu chưa dành biên an toàn. Diễn tập với tải đỉnh, tính cả thời gian quay lại và chốt ngưỡng dừng.

<details>
<summary>Hỏi tiếp — Cần giữ 30 phút cho rollback?</summary>

Chỉ còn 50 phút cho xử lý thay đổi cuối nếu các bước nối tiếp. Nếu không đạt thì giảm lượng tồn trước khi đóng ghi, điều chỉnh lịch hoặc xin lại cửa sổ.

</details>

</details>

## Q95 · Chuyên sâu

**Chạy UAT lần hai cùng file nhưng có thêm 400 khách mới trên hệ thống đích. Bạn điều tra điều gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

So checksum, phiên mapping và ID lần nhập. Kiểm ID do đích tự sinh, quy tắc upsert và các lần timeout sau commit. Tách 400 bản theo khóa nguồn để phân biệt trùng, tách chi nhánh hợp lệ và cập nhật của người dùng trong lúc thử.

<details>
<summary>Hỏi tiếp — Đích chỉ hỗ trợ tạo mới và không trả biên nhận khi timeout?</summary>

Dừng tự động gửi lại các bản chưa rõ kết quả. Tra bằng mã tham chiếu hoặc xuất bản ghi đích để đối chiếu. Nếu không thể truy hồi, cần cơ chế xác minh với bên nhận trước khi tiếp tục.

</details>

</details>

## Q96 · Chuyên sâu

**The client wants to go live tonight. All totals match, but 32 invoices have no customer mapping. What would you tell them?**

<details>
<summary>Đối chiếu câu trả lời</summary>

“I would hold the affected invoices. The totals reconcile, but we cannot assign 32 invoices to a customer. I would share the exception list with the billing owner, agree on the release criteria and confirm the next decision time.”

Nêu tiếp tác động nếu tách hóa đơn làm sai công nợ. Khi đó cần giữ cả nhóm phụ thuộc tới khi đủ điều kiện.

<details>
<summary>Hỏi tiếp — What evidence would change your recommendation?</summary>

“I would need approved mappings, a rerun showing zero orphan invoices and a balance check by customer and currency. Then I would ask the business owner to sign off.”

</details>

</details>

## Tự đánh giá

Bạn phải chỉ ra ai duyệt mapping, vì sao tổng khớp vẫn có thể sai và khi nào cần dừng chuyển đổi. Ôn [đối soát và phát hành](../04_airflow_dbt.md) · [chuyển kho](../../05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md).

[Mục lục theo công ty](README.md) · [Bộ câu hỏi nền tảng](../README.md)
