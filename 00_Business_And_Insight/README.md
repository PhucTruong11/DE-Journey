# Business và insight · bắt đầu từ người ra quyết định

Một báo cáo có thể đúng số và vẫn không giúp người xem chọn hành động. Chẳng hạn khi câu hỏi là “có nên sửa nút so sánh?”, số người mở trang sản phẩm chưa đủ. Cần biết ai có cơ hội thấy nút, thao tác xảy ra theo thứ tự nào và bằng chứng nào cho thấy thay đổi giao diện có tác động.

| Mức | Đọc | Đầu ra dùng được |
| --- | --- | --- |
| Core | [00 · Đặt câu hỏi](manual/00_focus_question_and_insight.md) | Người quyết định, lựa chọn, hạn, kỳ so sánh và giả thuyết cạnh tranh |
| Core | [01 · Chỉ số, grain và nguồn](manual/01_metrics_grain_contract.md) | Một dòng có nghĩa gì, khóa nào, tử và mẫu nào, mốc nào được tính |
| Core | [02 · Ba quy trình kinh doanh](manual/02_business_domains.md) | Bán lẻ theo giao dịch, thuê bao theo mốc, giao vận theo vòng đời |
| Core → Advanced | [03 · Cây KPI và hiệu quả từng khách](manual/03_metric_tree_and_unit_economics.md) | Phân rã chênh lệch, tính CAC, kiểm đóng góp và độ trưởng thành cohort |
| Advanced | [04 · Chẩn đoán và A/B](manual/04_diagnosis_and_experiments.md) | Loại trừ sai số đo, tách ảnh hưởng cơ cấu, hiểu độ bất định và giới hạn nhân quả |
| Core khi nhận dự án | [05 · Nghiên cứu domain](manual/05_domain_discovery.md) | Đi từ cách công ty tạo giá trị đến vòng đời, ngoại lệ và yêu cầu kỹ thuật |
| Case | [Cùng dữ liệu, khác quyết định](cases/same_data_different_decisions.md) | Cửa hàng và sàn, nền tảng và khách sạn, giữ khách và giữ giá trị thuê bao |

Khi đã rõ người hành động và hạn cuối, xem [cách chọn tech stack](../05_System_Design_And_Ops/manual/06_selecting_a_stack.md).

Xem [cách phân tích domain LapLapTech](../07_LapLapTech_Pipeline/01_Domain/README.md) và [cách giải thích khi tỷ lệ so sánh giảm nhưng số phiên tăng](../07_LapLapTech_Pipeline/02_Business_Questions_And_Insights/README.md).

## Từ cuộc trao đổi tới yêu cầu kỹ thuật

| Câu cần hỏi | Câu trả lời mẫu | Hệ quả cho DE |
| --- | --- | --- |
| Nếu con số thay đổi, ai làm gì? | Product chọn kiểm tra tracking hoặc thay đổi luồng | Lưu cả dữ liệu hành vi và bằng chứng độ phủ |
| Đối tượng nào được đưa vào mẫu? | Mỗi phiên-ngày có lượt xem A | Giữ cả phiên chưa có B, tránh chỉ đếm phiên thành công |
| Ghi nhận bằng đồng hồ nào? | Ngày máy chủ nhận theo giờ Việt Nam | Lưu riêng thời điểm thao tác, nhận và nạp |
| Khi nào được phép kết luận? | Sau khi đủ phạm vi nguồn, kiểm tra sự kiện hòa giờ | Gắn ngày đủ cuối cùng, tỷ lệ mất ID và nhãn dữ liệu tạm |
| Điều gì có thể bác bỏ giả thuyết? | Mất event ở một phiên bản ứng dụng | Đối chiếu theo phiên bản trước khi đề xuất thay giao diện |
| Ai sẽ đo lại? | Nhóm phân tích cùng Product | Lưu phiên bản chỉ số, kỳ so sánh, quyết định và mốc xem lại |

Đọc [thiết kế luồng dữ liệu](../04_Data_Processing/00_ELT_Flow/manual/README.md) khi đã chốt đầu vào. Theo [một case sản phẩm đi hết pipeline](../05_System_Design_And_Ops/cases/product_funnel.md) hoặc trở về [mục lục DE](../DE_Hub/README.md).

Khi quyết định dựa vào dự báo, xem [chi phí của việc bỏ sót](../06_AI_ML_For_DE/manual/02_ml_and_evaluation.md) và [vì sao khách sạn cần xác suất hủy đã hiệu chỉnh](../06_AI_ML_For_DE/cases/01_platform_comparison.md).
