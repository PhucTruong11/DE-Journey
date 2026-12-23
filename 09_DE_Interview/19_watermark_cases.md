# 19 · Nếu là em, em đặt watermark ở đâu?

[Phỏng vấn DE](README.md) · [Các sự cố khác](20_decision_cases.md) · [Viết SQL kiểm mốc](21_sql/03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút)

**Cách luyện.** Đọc đề, vẽ trục thời gian và nói trong 90 giây. Chỉ mở đáp án khi đã ghi một giá trị cụ thể cho mốc trước và sau lỗi. Các số dưới đây là giả định phỏng vấn. Giờ hiển thị theo Việt Nam, cùng ngày trừ khi ghi khác.

**Câu mở đầu** — “Mình đang cần biết đã nạp bền đến đâu, hay khi nào được phát kết quả theo giờ sự kiện? Nếu đích là dashboard, em cần biết nó được phép hiển thị số tạm hay chỉ số đã đối soát.”

| Cần trả lời | Trạng thái cần theo dõi | Sai lầm |
| --- | --- | --- |
| Lấy tiếp trang nào? | Cursor của lần đọc trong một ảnh nguồn cố định | Lấy timestamp cuối trang rồi bỏ các dòng bằng giờ |
| Nguồn nào đã ghi đủ tới đâu? | Biên trên loại trừ của các khoảng liên tục đã xác nhận, từng nguồn | Dùng MAX toàn bảng, bỏ qua khoảng trống |
| Khi nào phát kết quả cửa sổ? | Watermark theo event time và chính sách nhận muộn | Nhầm với offset khôi phục sau lỗi |
| Người xem đang đọc bản nào? | Phiên được công bố kèm phạm vi và bằng chứng kiểm | Dùng mốc Raw thay cho mốc phát hành |

[W1 · Trang API](#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang) · [W2 · Khoảng trống](#w2--bốn-khoảng-song-song-khoảng-thứ-hai-bị-lỗi) · [W3 · Raw và Silver](#w3--raw-có-id-nhưng-silver-thiếu-sau-backfill) · [W4 · Event time](#w4--streaming-có-một-partition-im-lặng)

## W1 · API đơn hàng, bản sửa đến muộn và lỗi giữa hai trang

**Đề của người phỏng vấn.** Mỗi 15 phút nạp đơn từ API vào Raw rồi tính doanh thu. Nguồn chỉ giữ trạng thái mới nhất, hỗ trợ ảnh chụp cố định, lọc theo `updated_at`, sắp theo `(updated_at, id)` và trả hai dòng mỗi trang. Đồng hồ nguồn chỉ chính xác đến giây. Đôi khi bản sửa xuất hiện trên API muộn 18 phút. Raw đã kiểm đến trước 10:00. Lúc 10:15 em đọc gì? Nếu chết giữa chừng, em làm sao để không mất đơn hoặc nhân tiền?

| ID | Giờ đặt | updated_at | Lần đầu thấy trên API | Phiên | Tiền |
| --- | --- | --- | --- | ---: | ---: |
| A | 08:00 | 09:56 | 10:12 | 2 | 120 |
| B | 09:00 | 10:05 | 10:05 | 1 | 40 |
| C | 09:10 | 10:05 | 10:06 | 1 | 60 |
| D | 09:30 | 10:05 | 10:07 | 1 | 10 |
| E | 10:15 | 10:15 | 10:15 | 1 | 30 |

Trước lần chạy, đích chỉ có A phiên 1 giá 100. Các đơn đều hợp lệ, cùng loại tiền. Mục tiêu là **trạng thái hiện hành**, mỗi ID một dòng. Hãy nói trang đầu, trang sau, số tiền và mốc được phép lưu.

<details>
<summary>Gợi ý khi bí · Tại sao chỉ thêm dấu bằng vẫn chưa đủ?</summary>

Điều kiện lớn hơn 10:05 mất C và D. Lớn hơn hoặc bằng 10:05 có thể đọc B, C mãi nếu trang chứa đầy các dòng cùng giờ. Còn A thì cả hai cách đều có thể bỏ sót. Đây là hai lỗi độc lập.

</details>

<details>
<summary>Trả lời mẫu và cách tính từng bước</summary>

“Em sẽ hỏi nguồn có cập nhật thời điểm khi sửa, có cung cấp bản xóa và có cam kết độ trễ tối đa không. Với yêu cầu trạng thái hiện tại, em dùng ảnh chụp cố định và đọc chồng 30 phút để bắt A. Em đi trang bằng cặp giờ sửa và ID. Em lưu từng trang theo lô, kiểm đã hết trang, rồi mới xác nhận mốc Raw. Khi tính doanh thu em chọn phiên mới nhất của mỗi đơn và thay số cũ. Nếu nguồn có thể sửa quá 30 phút, em cần thêm đối soát hoặc luồng thay đổi.”

1. **Chốt phạm vi.** Gọi mốc cũ là W = 10:00 và cận trên cố định U = 10:15 theo nguồn. Đọc `[W − 30 phút, U) = [09:30, 10:15)`. Dùng giờ sửa để tìm thay đổi, giờ đặt để xác định ngày doanh thu. E thuộc kỳ sau. Mốc W cho biết phạm vi từng quét thành công trên ảnh khi đó, không đảm bảo nguồn không bổ sung dữ liệu cũ.
2. **Đi trang.** Trang 1 có A2, B1. Trên cùng ảnh, giữ nguyên khoảng và thêm `updated_at > 10:05 OR (updated_at = 10:05 AND id > 'B')` trong ngoặc. Trang 2 có C1, D1. Phải đọc tín hiệu kết thúc hoặc trang rỗng theo hợp đồng API vì trang 2 cũng đủ hai dòng. ID chỉ phân thứ tự các đơn trong ảnh, phiên mới quyết định bản thắng.
3. **Ghi và phục hồi.** Lưu ID ảnh, khoảng, trang, số dòng và dấu kiểm nội dung. Nếu chết sau trang 1, W vẫn 10:00. Tiếp tục nếu ảnh còn hạn và trang khớp. Nếu ảnh hết hạn, đọc lại cả khoảng trong lô mới, tránh ghép nửa ảnh cũ với nửa ảnh mới.
4. **Xác nhận Raw.** Kiểm đủ chuỗi trang và so tổng với nguồn cùng ảnh nếu có. Sau khi dữ liệu và biên nhận bền, cập nhật W từ 10:00 lên 10:15 có điều kiện mốc cũ vẫn là 10:00. Nếu bị worker khác vượt trước, đọc lại trạng thái. Nếu chết sau ghi trước cập nhật, nhận diện lô cũ rồi xác minh lại. Khoảng rỗng vẫn tiến được khi có bằng chứng đã đọc hết nguồn.
5. **Tính lại đích.** Raw có thể giữ lịch sử quan sát. Ở bảng hiện hành, cùng ID và phiên giống nội dung thì bỏ lặp, cùng phiên khác tiền thì chặn để điều tra. Phiên cũ đến sau không ghi đè bản mới. A thay 100 thành 120. Có 4 đơn, tổng 230, tăng 130. Chạy lại cùng ảnh vẫn 230. Kỳ sau thêm E được 260 nếu không có thay đổi khác.
6. **Phát hành.** Chỉ chuyển người đọc sang phiên mới sau kiểm khóa, tiền theo ngày và độ phủ. Nếu Gold lỗi sau khi Raw đã tiến, giữ phiên đã công bố, dựng lại từ lô Raw đã ghi. Không dùng W mới của Raw để bỏ qua lô Gold còn nợ.

**Tại sao 30 phút?** Đây là giả định thử nghiệm có dư địa so với 18 phút đã thấy. Với tốc độ thay đổi đều, mỗi lượt quét 45 phút thay cho 15 phút, tức khoảng 3 lần số dòng. Đo phân phối độ trễ theo nguồn, tỷ lệ sửa ngoài cửa sổ bằng đối soát độc lập, hạn mức gọi và SLA. Chỉ nhìn các bản đã bắt được sẽ đánh giá thiếu phần bị bỏ sót.

</details>

<details>
<summary>Hỏi xoáy · Nếu không được quét gấp ba hoặc có xóa cứng?</summary>

| Lựa chọn | Lợi ích | Đánh đổi và điều kiện chuyển |
| --- | --- | --- |
| Đọc chồng và cập nhật theo phiên | Triển khai được khi chỉ có API | Tốn quota, bỏ sót sửa quá muộn, không thấy dòng biến mất |
| Chờ nguồn ổn định 20 phút rồi mới quét | Giảm đọc lặp nếu có cam kết mọi thay đổi hiện trong 20 phút | Trễ thêm ít nhất 20 phút, chưa kể nhịp chạy. Không phù hợp màn hình cần dưới 15 phút |
| CDC hoặc nhật ký thay đổi có thứ tự | Theo vị trí commit, có thể thấy bản xóa và phiên trung gian | Cần quyền, ảnh ban đầu nhất quán, lưu log đủ dài và kế hoạch xử lý khi mất đoạn |
| So ảnh đầy đủ định kỳ | Phát hiện ID biến mất và sửa cũ | Tốn đọc, chỉ kết luận xóa khi hai ảnh cùng phạm vi và ảnh mới đầy đủ |

Nếu API không có ảnh ổn định, phân trang bằng cặp khóa vẫn có thể hụt khi dữ liệu di chuyển. Với yêu cầu truy đủ mọi lần đổi trạng thái, nguồn chỉ giữ bản cuối không đủ. Nêu giới hạn và đề nghị nhật ký thay đổi. Nếu mục tiêu chỉ là bảng hiện hành và chấp nhận điều chỉnh ngày sau, có thể dùng đọc chồng kèm so ảnh cuối ngày.

</details>

**Viết ngay** [S10 · Phân trang cùng timestamp](21_sql/03_pipeline.md#s10--trang-thứ-hai-có-ba-dòng-trùng-giây-ở-biên--10-phút) rồi đổi số dòng một trang từ 2 xuống 1. Đối chiếu [Q24](03_python_ingestion.md#q24--chuyên-sâu) khi tiến trình chết sau ghi.

## W2 · Bốn khoảng song song, khoảng thứ hai bị lỗi

Nguồn A đã xác nhận trước 09:00. Bốn khoảng 15 phút lần lượt có kết quả **đạt, lỗi, đạt, đạt**. Khoảng thứ ba rỗng nhưng đã có biên nhận nguồn đầy đủ. Nguồn B đã đủ trước 10:00. Báo cáo cần cả A và B. Có thể nâng mốc đến 10:00 để khỏi đọc lại không?

<details>
<summary>Đáp án · Vẽ một hàng cho mỗi nguồn</summary>

“Em giữ riêng biên nhận từng khoảng và mốc liên tục. A mới đi tới 09:15, B tới 10:00. Nếu chỉ cần phần giao đã đủ, giới hạn là 09:15. Báo cáo nguyên giờ 09–10 vẫn bị chặn. Em sửa khoảng 09:15–09:30 rồi kiểm các biên nhận sau nó thuộc đúng bộ dữ liệu. Nếu đủ, A có thể tiến thẳng tới 10:00.”

- Chạy tuần tự dễ phục hồi, nhưng thời gian chờ là tổng bốn khoảng. Chạy song song nhanh hơn khi nguồn chịu tải, đổi lại phải quản lý khoảng trống và tranh chấp ghi.
- Không coi việc không tìm thấy file là bằng chứng khoảng rỗng. Sinh danh sách khoảng phải có từ lịch. Lấy bản xác nhận thành công còn hiệu lực theo nguồn và khoảng. Một lần retry thất bại không tự phủ định một bản thành công đã xác minh.
- Nếu kết quả tính tích lũy phụ thuộc khoảng trước, chỉ tái sử dụng phần Raw độc lập. Tính lại kết quả dẫn xuất phía sau khoảng lỗi. Với nguồn khác lịch, so theo các kỳ phải giao thay vì lấy MIN thời gian một cách máy móc.

**Hỏi tiếp.** Khoảng thứ tư đã có 20 dòng, chạy lại thành 19 thì sao? So khóa và phiên ảnh. Xác minh xóa hợp lệ hay thiếu dữ liệu trước khi thay biên nhận cũ. Không cộng hai lần chạy thành 39.

</details>

Thử [S11 · Tìm mốc liên tục bằng SQL](21_sql/03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút) và [Python 1](10_live_coding.md#python-1--biên-nhận-tới-trái-thứ-tự).

## W3 · Raw có ID nhưng Silver thiếu sau backfill

Biến thể từ [LapLapTech Q61](08_projects.md#q61--ứng-dụng). Mốc lớn nhất ở Silver là 10:30. Silver đọc lại 2 giờ theo giờ sự kiện. Lúc 10:40, Raw vừa được bổ sung sự kiện X lúc 08:15 của phiên S. Trước bản bổ sung, có 10 phiên, 2 phiên đã so sánh sản phẩm. X là lượt so sánh đầu của S, S thuộc 10 phiên cũ. Chỉ số đúng là bao nhiêu? Sửa ở đâu?

<details>
<summary>Đáp án · Phân biệt sửa hôm nay và cải tiến lâu dài</summary>

“Em kiểm ID X ở nguồn, Raw và Silver cùng phiên dữ liệu. Silver chỉ đọc từ 08:30 nên dù Raw đã đủ nó vẫn mất X. Em sẽ lấy lại toàn bộ phiên S từ dữ liệu chuẩn, dựng lại nhóm ngày có S và so tập khóa cùng tử số, mẫu số. Nếu phiên giữ nguyên thì 2/10 thành 3/10, tăng 10 điểm phần trăm. Chạy lại phải vẫn là 3/10.”

**Nếu chỉ thêm lookback?** Mở tới 3 giờ bắt được X lần này, sửa ít code nhưng vẫn hụt các lần xa hơn. Hai cửa sổ ở hai tầng không cộng thành bốn giờ.

**Nếu backfill thường xuyên?** Đề xuất chuyển danh sách khóa thay đổi theo phiên nạp Raw sang Silver. Theo dõi lô cuối đã tiêu thụ độc lập với giờ xảy ra sự kiện. Chi phí là lưu quan hệ từ ID tới phiên và ngày, kể cả giá trị trước khi sửa. Nếu không truy được danh sách khóa, xây lại các partition có thể bị ảnh hưởng rồi đối soát. Tách trạng thái backfill khỏi mốc nạp thường.

**Nếu X làm nối hai phiên?** Không còn giả định mẫu số 10. Tính lại chuỗi sự kiện của người dùng tới khoảng ngắt phiên ổn định ở cả hai phía, so ID cũ và mới, rồi dựng lại các ngày bị ảnh hưởng. Ghi phiên điều chỉnh để giải thích khác biệt với báo cáo đã gửi.

</details>

## W4 · Streaming có một partition im lặng

Bảng đếm theo cửa sổ `[10:00,10:05)`. Trong **mô hình giả định của đề**, mỗi partition lấy giờ sự kiện lớn nhất đã thấy trừ 2 phút. Mốc chung là giá trị nhỏ nhất giữa các đầu vào đang hoạt động và không lùi. Phát lần đầu khi mốc đạt cuối cửa sổ, cho sửa đến trước khi mốc đạt 10:08. P0 thấy tối đa 10:09, P1 thấy tối đa 10:04 rồi im. Khi nào phát? Nếu P1 quay lại với sự kiện 10:04 thì sao?

<details>
<summary>Đáp án · Tính mốc, nêu cách xử lý và bảo vệ lựa chọn</summary>

1. P0 đạt 10:07, P1 đạt 10:02. Mốc chung 10:02. Chưa phát theo quy tắc trên dù đồng hồ treo tường đã 10:20.
2. Kiểm nguồn và độ tồn đọng. Nếu P1 thực sự rảnh và thỏa chính sách idle, bỏ P1 khỏi phép lấy MIN. Mốc lên 10:07. Giả sử phát 40 sự kiện, phiên 1. Nếu P1 mất kết nối thì cảnh báo thiếu nguồn và ghi rõ số tạm.
3. Nếu P1 trả một ID mới lúc mốc vẫn 10:07, thời điểm sự kiện 10:04 thuộc cửa sổ cũ. Cập nhật cùng khóa cửa sổ thành 41, phiên 2. Đích thay phiên 1, không cộng 40 và 41. Trùng ID đã tính thì vẫn 40. Sự kiện đúng 10:05 thuộc cửa sổ kế.
4. Nếu ID mới đến khi mốc đã đạt 10:08, chuyển vào luồng điều chỉnh bền vững và đối soát theo lô theo chính sách đề. Ghi cả giờ đến, ID và lý do. Khôi phục checkpoint để replay không tự quyết định số đã công bố có cần sửa.

**Chọn đánh đổi.** Chờ P1 giữ ưu tiên đầy đủ nhưng có thể trễ vô hạn. Tách idle giảm trễ nhưng tăng bản sửa. Giữ trạng thái lâu hơn tốn bộ nhớ, dung lượng checkpoint và thời gian phục hồi. Nếu màn hình cần nhanh còn báo cáo cuối ngày cần chính xác, dùng kết quả tạm có phiên cho màn hình và một lần chốt trên lịch sử đủ nguồn cho báo cáo. Trước khi chọn thông số, đo độ trễ đuôi, số bản sửa, dung lượng state và SLA của từng bên.

**Câu chốt.** “Em sẽ không mang nguyên con số hai phút sang mọi engine. Em cần xác nhận cách hệ thống tạo mốc, phát lại kết quả, dọn state và cách đích nhận bản sửa.” Đối chiếu [Q44–Q48](06_streaming.md#q44--ứng-dụng).

</details>

## Tự chấm mỗi case trên 10

Mỗi mục 2 điểm nếu có số hoặc ví dụ đúng, 1 nếu chỉ nêu nguyên tắc, 0 nếu bỏ qua.

- Chốt được người đọc, grain, khóa, đồng hồ và điều kiện đủ.
- Tính được mốc hoặc kết quả trước và sau khi đổi một giả định.
- Chỉ rõ nơi ghi bền, điều gì xảy ra khi lỗi và cách retry.
- So được ít nhất hai phương án trên cùng tiêu chí và nêu khi nào đổi.
- Đưa được phép kiểm về khóa, tổng và phiên người dùng thấy.

Nếu dùng MAX để bỏ qua khoảng mất hoặc coi kết quả chưa đủ nguồn là đã chốt, hãy giải lại với một ID cụ thể trước khi tăng độ khó.
