# Phỏng vấn theo case · Từ bản vẽ đến code chạy được

Chọn một case và giữ nguyên bối cảnh qua ba vòng. Bạn có thể luyện riêng từng vòng trong 25–40 phút. Các đề dưới đây mô phỏng công việc DE theo [nguồn và phạm vi của từng bộ đề](../README.md). Thời gian, quy trình, sơ đồ, công nghệ và thang điểm do người soạn đề xuất để tự luyện. Chưa có xác nhận đây là cấu trúc tuyển dụng hoặc hệ thống nội bộ của các công ty.

| Case 90 phút | Kiến trúc và tình huống cần bảo vệ | SQL · 22 phút | Python · 18 phút |
| --- | --- | --- | --- |
| [MoMo](01_momo.md) | Trạng thái nhanh và doanh số đã chốt, xử lý khi tệp đến trễ | Chọn phiên đã biết tại từng cutoff | Đối soát hai tập khóa |
| [VNGGames](02_vnggames.md) | Bảng xếp hạng, tải lệch và mốc trao thưởng | Tính điểm khi có bản sửa | Gộp top K bằng heap |
| [FPT Software](03_fpt_software.md) | CRM và ERP khác mốc, quyết định có chuyển hệ thống không | Kiểm mapping thiếu hoặc nhiều đích | Tìm trùng qua hai file đã sắp |
| [NAB · song ngữ](04_nab.md) | Dựng lại báo cáo, giải trình KPI khi thiếu một vùng | Gắn sự cố theo hai mốc thời gian | Gộp khoảng gián đoạn chồng nhau |
| [Viettel](05_viettel.md) | Tách luồng hiện tại và phát lại, kiểm soát phiếu sự cố | Nhóm các phút thiếu liên tiếp | Mô phỏng thời điểm mở và đóng phiếu |
| [VinFast](06_vinfast.md) | Telemetry trạm sạc, `Charging360` & MCP server khóa `vin` | Tổng `kWh` phiên sạc giữ cả `0` | Phát hiện khoảng mất heartbeat |
| [Global Fashion Group · song ngữ](07_global_fashion_group.md) | Đa thị trường FX/returns, AI-ready RAG & quản trị chi phí | Quy EUR giữ `missing_fx_rows` | Incremental hash diff cho embedding |

## Vòng 1 · Vẽ kiến trúc trong 25 phút

| Phút | Người phỏng vấn có thể hỏi | Điều cần viết lên bảng |
| --- | --- | --- |
| 0–4 | Ai dùng dữ liệu, để quyết định gì? | Đầu ra, hạn giao, mức sai được chấp nhận, hành động khi thiếu |
| 4–8 | Một dòng đại diện cho gì? | Ví dụ thật nhỏ với khóa nghiệp vụ, phiên, giờ sự kiện và giờ nhận |
| 8–15 | Vẽ luồng tối thiểu chạy được | Tên nguồn, chỗ ghi bền, bước chọn phiên, bảng đầu ra, ai được đọc |
| 15–20 | Tại sao chọn từng công nghệ? | Yêu cầu mà công nghệ đáp ứng, phương án đơn giản hơn và ngưỡng phải đổi |
| 20–25 | Chứng minh đầu ra dùng được bằng cách nào? | Phép đối soát, điều kiện chặn, cách gắn phiên và đường truy ngược |

**Một câu mở đầu có thể dùng.** “Cho em xác nhận hai màn hình có cần cùng độ mới và mức chắc chắn không. Em sẽ lấy một giao dịch cụ thể, vẽ lúc nó tới lần đầu và lúc có bản sửa. Sau đó em chọn chỗ lưu, cách chạy lại và phép kiểm trước khi người dùng thấy kết quả.”

**Bài tập trên bản vẽ.** Đánh số một đường đọc từ đầu đến cuối. Trên mỗi mũi tên, ghi dữ liệu gì được chuyển, theo khóa nào và ai xác nhận đã nhận. Dùng nét đứt cho quan hệ điều phối. Nếu nói Airflow chạy dbt, hãy chỉ ra kho nào thực hiện câu SQL và reader đang đọc bảng nào.

## Vòng 2 · Bảo vệ hệ thống trong 25 phút

1. **5 phút chốt giả định.** Nêu tải trung bình và đỉnh, kích thước, thời gian lưu, giờ chốt và mức dữ liệu được phép mất. Nếu thiếu số, hỏi rồi ghi giả định tạm lên bảng. Dùng cùng đơn vị khi tính.
2. **7 phút tính giới hạn.** Tính từ nơi ghi chậm nhất. Nếu đích xử lý μ bản ghi/s, nguồn vẫn thêm λ bản ghi/s và đang tồn B bản ghi, ước tính thời gian bắt kịp là `B / (μ − λ)` giây khi μ > λ. Nêu điều kiện có thể tách tải. Cộng thời gian đợi, kiểm và công bố.
3. **8 phút thử lỗi.** Chọn một điểm sau ghi nhưng trước xác nhận. Nêu điều gì có thể quan sát, dữ liệu nào được phát lại và cách ngăn ghi đè phiên mới hơn. Tách nguy cơ trùng dữ liệu với nguy cơ lặp hành động bên ngoài.
4. **5 phút chốt quyết định.** Nêu phương án chọn, phương án bỏ, điều kiện đổi lựa chọn và thông báo cho người dùng nếu không kịp. Đừng hứa một mốc vừa tính ra mà chưa nói điều kiện.

| Câu vặn | Cách trả lời có thể kiểm chứng |
| --- | --- |
| “Tại sao cần Kafka?” | Nêu bên đọc độc lập, thời gian cần giữ log, tải đỉnh và nhu cầu phát lại. Nếu một bảng cập nhật theo lô vẫn đạt hạn, tính chi phí vận hành trước khi thêm broker. |
| “DAG thành công, sao số vẫn cũ?” | Tìm ngày dữ liệu và ID lô, truy phiên đã công bố, sau đó đọc qua đúng quyền và cache của BI. Đưa một truy vấn hoặc mã bản ghi để phân biệt các khả năng. |
| “Có exactly-once rồi, sao vẫn trùng?” | Khoanh vùng bảo đảm từ đâu đến đâu. Thử lỗi sau khi phía ngoài đã nhận nhưng trước khi trả lời. Tìm biên nhận, khóa chống trùng và cách xử lý kết quả chưa rõ. |
| “Cắt một nửa ngân sách thì bỏ gì?” | Xếp chi phí theo luồng. Hạ tần suất phần ít khẩn cấp trước, so hạn giao và chi phí trên cùng tải. Giữ bằng chứng cần để phát hiện sai và phục hồi. |

## Vòng 3 · Live coding trong 40 phút

**SQL dùng DuckDB, Python dùng thư viện chuẩn từ 3.10.** Mỗi khối lời giải chạy độc lập. Đọc đề, tự viết trước khi mở phần đối chiếu. Các ví dụ dùng dữ liệu giả lập và không cần kết nối dự án.

| Bước | SQL | Python |
| --- | --- | --- |
| Chốt đầu vào | 3 phút xác định grain, tính duy nhất, NULL và hai biên | 3 phút hỏi kiểu dữ liệu, thứ tự, giới hạn RAM và trường hợp rỗng |
| Nói thuật toán | 3 phút dự đoán kết quả theo từng khóa | 2 phút giải bằng tay với ba phần tử và chọn cấu trúc dữ liệu |
| Viết | 10 phút tách CTE theo bước thay đổi grain | 8 phút viết hàm, đặt tên trạng thái, giữ điều kiện đúng sau mỗi vòng lặp |
| Kiểm và phản biện | 6 phút thêm bản trùng, bản sửa hoặc dòng không khớp | 5 phút thêm test, nêu độ phức tạp và giới hạn khi tăng tải |

**Khi bí.** Nói rõ phần đã chắc, dựng trường hợp nhỏ nhất đang sai rồi sửa. Ví dụ “Em đang đếm phiếu thay vì đếm deployment. Với D1 có hai phiếu, mẫu bị nhân. Em sẽ cố định bảng đủ điều kiện trước, sau đó đếm deployment bị ảnh hưởng và thử lại cả trường hợp không có phiếu.”

**Khi được yêu cầu tối ưu.** Nêu chi phí hiện tại, chọn một yếu tố để đo như số dòng trung gian, byte shuffle hay đỉnh RAM. Sau thay đổi phải trả đúng cùng kết quả trên mẫu cũ và phản ví dụ. Xem thêm [đọc execution plan](../../../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md).

## Phiếu tự chấm · 30 điểm

Mỗi hàng 5 điểm. Mỗi ý thể hiện được nhận 1 điểm. Người chấm ghi lại câu nói, phép tính hoặc test làm bằng chứng.

| Phần | Năm ý cần quan sát |
| --- | --- |
| Kiến trúc · hợp đồng | Người dùng, hạn giao, grain, khóa, quy tắc thời gian |
| Kiến trúc · luồng | Nguồn chuẩn, lưu bền, biến đổi, kiểm trước phát hành, lý do chọn stack |
| Hệ thống · tải | Đơn vị, tải đỉnh, giới hạn thực, thời gian dự phòng, ngưỡng đổi phương án |
| Hệ thống · lỗi | Điểm hỏng, tín hiệu phát hiện, phạm vi ảnh hưởng, khôi phục an toàn, thông báo |
| SQL | Mẩu dữ liệu, đúng kết quả, giữ mẫu số hoặc khóa cần thiết, test biên, giải thích chi phí |
| Python | Hợp đồng hàm, thuật toán, kết quả mẫu, phản ví dụ, độ phức tạp |

Mục tiêu tự luyện là đạt 8/10 ở từng vòng. Nếu còn làm sai tiền, để lộ dữ liệu, dùng thông tin tương lai hoặc tạo hiệu ứng lặp khi retry, làm lại case đó trước khi tăng độ khó. Đổi đúng một giả định ở lần sau và giải thích phần thiết kế nào còn giữ được.

[Quay lại 88 câu theo 11 công ty](../README.md) · [Ba buổi theo cấp độ](../../11_mock_interviews.md) · [Bản đồ 4 nhóm công ty VN](../../13_company_tiers_and_round_playbook.md) · [3 Drill thời đại AI](../../15_ai_era_mock_drills.md)
