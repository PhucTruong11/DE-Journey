# 21 · Luyện SQL trực tiếp trong phỏng vấn DE

[Phỏng vấn DE](../README.md) · [Watermark và replay](../19_watermark_cases.md) · [SQL và Python theo công ty](../12_companies_vn/rounds/README.md)

**Bắt đầu bằng [S02](01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút).** Dành 12 phút tính conversion theo kênh. Nếu kết quả web là 2/3, quay lại xác định một dòng đại diện cho người hay lần thanh toán. Nếu ra 1/2, giải thích vì sao không làm mất kênh chưa có người trả tiền.

## Nhìn đề để chọn cách giải

Các nhóm JOIN, tổng hợp, xếp hạng, mức lương thứ hai, chuỗi liên tiếp và quay lại ngày hôm sau có thể luyện thêm trong [LeetCode SQL 50](https://leetcode.com/studyplan/top-sql-50/) và [bộ luyện SQL DataLemur](https://datalemur.com/questions). Bài bên dưới tự biên soạn, có thêm tình huống vận hành DE. Thứ tự ưu tiên dựa trên kỹ năng cần dùng lại, không phải thống kê tần suất ra đề của công ty.

| Bài | Đề có dấu hiệu gì? | Phép giải nên nghĩ đến | Câu cần hỏi trước |
| --- | --- | --- | --- |
| [S01](01_joins_and_rank.md#s01--ai-chưa-mua-thành-công--8-phút) | Chưa từng, không tồn tại | NOT EXISTS | Có khách vãng lai NULL không? |
| [S02](01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút) | Tỷ lệ thành công | Cờ mỗi người rồi cộng và chia | Mẫu số là người hay lần thử? |
| [S03](01_joins_and_rank.md#s03--mức-lương-cao-thứ-hai--8-phút) | Lương cao thứ hai | MAX có điều kiện, DENSE_RANK | Hai người cùng mức có chiếm hai vị trí? |
| [S04](01_joins_and_rank.md#s04--top-2-theo-ngành-đồng-hạng-ở-biên--12-phút) | Top N mỗi nhóm | GROUP BY rồi xếp hạng trong nhóm | Lấy đúng N dòng hay giữ đồng hạng? |
| [S05](02_time_and_cohort.md#s05--tổng-trượt-ba-ngày-và-tăng-trưởng-ngày--15-phút) | Tổng trượt, tăng trưởng | Lịch, LAG và khung ROWS | Ngày vắng là 0 hay chưa chốt? |
| [S06](02_time_and_cohort.md#s06--người-đăng-nhập-ít-nhất-ba-ngày-liên-tiếp--15-phút) | N ngày liên tiếp | Ngày trừ số thứ tự hoặc LAG và SUM | Có lặp ngày? Có bỏ cuối tuần? |
| [S07](02_time_and_cohort.md#s07--retention-d1-cohort-chưa-đủ-tuổi--15-phút) | Retention D1 | Nối người và ngày kế tiếp | Cohort nào đã đủ thời gian quan sát? |
| [S08](02_time_and_cohort.md#s08--funnel-đúng-thứ-tự-trong-30-phút--20-phút) | Funnel theo thứ tự | Giữ từng điểm bắt đầu, nối theo thời gian | Có giới hạn từng bước hay cả chuỗi? |
| [S09](03_pipeline.md#s09--một-giao-dịch-nhiều-phiên--12-phút) | Phiên mới nhất, xóa, gửi lặp | Xếp phiên trước khi loại bản xóa | Phiên có đáng tin và duy nhất? |
| [S10](03_pipeline.md#s10--trang-thứ-hai-có-ba-dòng-trùng-giây-ở-biên--10-phút) | Phân trang bị hụt dữ liệu | Cận cố định và khóa ghép | Ảnh dữ liệu có thay đổi giữa hai trang? |
| [S11](03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút) | Mốc nạp có khoảng trống | Lịch kỳ vọng trừ phần đã xác nhận | Rỗng đã kiểm hay thiếu hẳn? |
| [S12](03_pipeline.md#s12--hai-hệ-thống-cùng-tổng-tiền-vẫn-lệch-dữ-liệu--15-phút) | Hai bảng lệch dù cùng tổng | FULL OUTER JOIN và phân loại | Đã so cùng phiên, khóa và đơn vị chưa? |

**Nếu chỉ có một tiếng**, làm [S02](01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút), [S04](01_joins_and_rank.md#s04--top-2-theo-ngành-đồng-hạng-ở-biên--12-phút), [S05](02_time_and_cohort.md#s05--tổng-trượt-ba-ngày-và-tăng-trưởng-ngày--15-phút) và [S11](03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút), còn 3 phút giải thích một lỗi mình vừa phát hiện. Nếu đã làm được, chuyển sang [JOIN hai nhánh nhiều dòng, tách phiên, chọn phiên tại cutoff](../10_live_coding.md) và [7 vòng SQL theo công ty](../12_companies_vn/rounds/README.md).

## Chia 15 phút làm bài

1. **Phút 0–2.** Chốt một dòng đầu ra, cột khóa, kỳ, cách xử lý hòa và thiếu dữ liệu. Hỏi người phỏng vấn dùng hệ SQL nào. Ví dụ trong bộ này dùng DuckDB và dữ liệu giả lập với VALUES.
2. **Phút 2–4.** Tự viết kết quả đúng cho ba dòng nhỏ. Chủ động tạo một dòng trùng hoặc một đối tượng không có giao dịch. Đoán số hàng sau JOIN.
3. **Phút 4–10.** Đặt tên CTE theo nội dung như `daily`, `ranked`. Mỗi bước giải một việc. Giữ khóa cần truy ngược tới cuối. Nếu kẹt, thay SELECT cuối bằng `SELECT * FROM daily ORDER BY d` trong S05 để quan sát đúng bước trước khi thêm window.
4. **Phút 10–13.** So số hàng, tập khóa, tổng, tỷ lệ với dự đoán. Đổi một dữ kiện sao cho hai lời giải đang cùng đúng sẽ cho kết quả khác nhau.
5. **Phút 13–15.** Nói chi phí lớn nhất, cách giảm dữ liệu đọc hoặc sắp xếp, một cách khác và điều kiện chọn. Nếu chưa có plan, nói rõ đó là giả thuyết cần đo.

## Mẹo khi người phỏng vấn không cho chạy code

| Triệu chứng | Phép thử nói được ngay |
| --- | --- |
| Tổng tiền tăng sau JOIN | Cho một đơn có hai dòng hàng và hai lần trả. Nếu ra bốn cặp, gộp từng nhánh trước. SUM DISTINCT theo tiền sẽ mất hai khoản hợp lệ bằng nhau |
| LEFT JOIN mất người chưa mua | Thay dữ liệu phải bằng tập rỗng. Nếu WHERE lọc trạng thái bên phải, dòng được bù NULL sẽ bị loại |
| Số dòng người mua cao bất thường | Sau bước chuẩn hóa, nhóm theo khóa cần duy nhất và kiểm HAVING COUNT(*) > 1. Kiểm NULL riêng |
| Muốn lọc hạng bằng WHERE ngay chỗ tính window | Tạo CTE tính hạng rồi lọc ở SELECT ngoài. Nếu dùng cú pháp riêng của engine, giải thích cách thay thế |
| Tỷ lệ sai | Nói rõ COUNT(*) đếm dòng, COUNT(cột) bỏ NULL. Ép kiểu trước khi chia, xử lý mẫu số 0, chỉ làm tròn cuối cùng |
| Đề tăng lên hàng tỷ dòng | Nêu khóa phân vùng, phạm vi đọc thêm cho window, số dòng trước và sau phép nối. Chỉ rõ bước nào phải sort hoặc phân phối lại dữ liệu |
| Còn hai phút chưa xong | Trình bày phần đã đúng, một phản ví dụ còn sai và bước tiếp theo. Đừng che sai bằng DISTINCT ở kết quả cuối |

## Tự chấm 10 điểm

Mỗi phần tối đa 2 điểm gồm chốt yêu cầu, suy luận từ dữ liệu, SQL đúng, kiểm biên, giải thích phương án khác. Nếu truy vấn đúng với mẫu nhưng sai khi thêm dòng lặp, làm lại ngay bằng dữ liệu đã đổi.

[Đọc JOIN](../../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) · [Window](../../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) · [Đọc query plan](../../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md)
