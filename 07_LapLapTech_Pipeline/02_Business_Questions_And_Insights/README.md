# 02 · Từ câu hỏi tới quyết định sản phẩm

## Có nên thay nút so sánh?

Giả định Product phải chọn giữa sửa nút, kiểm tracking và giữ giao diện để thu thêm bằng chứng. Trước cuộc họp, chốt hai tuần đủ ngày đã qua đối soát, cùng múi giờ và cùng phiên bản định nghĩa. Nếu tracking đổi giữa hai kỳ, tách theo phiên bản hoặc tạm ngừng so sánh.

| Cấp câu hỏi | Dữ liệu cần | Mức trả lời |
| --- | --- | --- |
| Có bao nhiêu phiên-ngày vừa xem chi tiết vừa mở trang so sánh? | Hai cờ trên một session-day | [Gold hiện có](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/dbt/models/gold/gold_daily_site_kpis.sql) |
| Bao nhiêu phiên-ngày có lần mở so sánh sau lần xem đầu? | Thời gian từng sự kiện và quy tắc hòa | Dựng lại từ Silver theo đồng hồ nguồn nhận |
| Có so đúng máy vừa xem? | ID máy ở chi tiết và tập ID của chính lần so sánh sau đó | Cần kiểm độ phủ ID và định nghĩa hành động |
| Có dùng nút đang muốn thay? | ID nút, lần hiển thị đủ điều kiện, hành động, liên kết với lần mở trang | Cần xác minh hoặc bổ sung tracking |
| Đổi nút sẽ tăng sử dụng? | Nhóm đối chứng, phân bổ ổn định, exposure, kết quả và chỉ số bảo vệ | Cần [thiết kế đo tác động](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) |

## Tình huống minh họa · tỷ lệ giảm nhưng số phiên so sánh tăng

Đặt D là tập phiên-ngày có `DeviceDetail` và C là tập có `CompareDevice`, đều là pageview. Dùng cùng bảy ngày trong tuần cho hai kỳ. Tổng theo kỳ là tổng số đếm trên từng ngày.

| Kỳ | Có D | Có C | Có cả D và C | Chỉ D | Chỉ C | Tỷ lệ cùng chạm trong D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Kỳ trước | 1.000 | 500 | 400 | 600 | 100 | 40% |
| Kỳ này | 1.500 | 650 | 450 | 1.050 | 200 | 30% |

Phiên-ngày có C tăng 30%, số có cả hai tăng 12,5%, còn tập D tăng 50%. Vì mẫu số tăng nhanh hơn nên tỷ lệ giảm **10 điểm phần trăm**. Chia 650 cho 1.500 sẽ ra 43,33% vì đưa cả 200 phiên-ngày chỉ có C vào tử số. [Streamlit cộng lại tử và mẫu](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/streamlit_app/data.py#L67-L76) trước khi tính tỷ lệ.

**Phần đáng điều tra** là 450 phiên-ngày tăng thêm ở nhóm chỉ D và 100 ở nhóm chỉ C. Đây là chênh lệch giữa hai tập đếm, không xác định được từng người đã đổi hành vi. Ưu tiên kiểm link trực tiếp và tracking trước khi thay nút.

| Giả thuyết | Cách phân biệt | Quyết định nếu có bằng chứng |
| --- | --- | --- |
| Một ngày chưa nạp đủ | So giờ nhận lớn nhất, độ phủ theo giờ và tổng độc lập từ nguồn | Gỡ ngày chưa chốt khỏi so sánh và xử lý dữ liệu |
| Đổi tên trang hoặc event | Đếm `source_page_name` và `page_name` theo ngày, so trước và sau phát hành | Sửa ánh xạ, kiểm taxonomy, tính lại phạm vi bị ảnh hưởng |
| Tăng traffic chỉ đọc thông số | So tỷ lệ từng nhóm thiết bị hoặc nguồn vào khi có tracking phù hợp | Kiểm thay đổi cơ cấu, tránh quy lỗi cho giao diện |
| Nút khó dùng trên một nhóm thiết bị | Đo theo lần hiển thị và thao tác đúng nút, kiểm lỗi UI | Ưu tiên thử nghiệm có đối chứng trên nhóm bị ảnh hưởng |

Không thể ghép trực tiếp `gold_user_os` toàn kỳ vào KPI từng ngày để suy ra tỷ lệ theo OS. Cần chọn quy tắc gán OS ở grain phiên-ngày rồi đối soát tổng trước và sau khi chia nhóm.

## Bốn câu hỏi khác có thể dùng ngay

| Người hỏi | Đường truy vết | Insight có thể hành động và giới hạn |
| --- | --- | --- |
| Nội dung nên bổ sung dòng máy nào? | `gold_brand_interest` → `gold_spec_popularity` → danh mục | Xác định hãng hoặc cấu hình nhiều lượt xem và ít mẫu được xem. Kiểm lại số máy được hiển thị trước khi kết luận thiếu sản phẩm |
| Hai hãng nào thường được đặt cạnh nhau? | `gold_brand_comparison` → `silver_comparison_session_device` | Chọn cặp để rà trang so sánh. Muốn xác nhận cùng thao tác thì tính cặp trong cùng event |
| Có nên viết bài cho một keyword? | `gold_search_analytics` → event tìm kiếm | Đối chiếu số lượt với số phiên. Một phiên tìm lại nhiều lần có thể là khó tìm. Cần số kết quả thực trả về để xác nhận |
| Nên đo pin máy nào trước? | `gold_battery_vs_interest` → `gold_performance_ranking` → benchmark | Tìm laptop có nhiều lượt xem nhưng thiếu bài đo phù hợp từ [bảng đầy đủ trước khi vẽ biểu đồ](../05_System_Architecture/README.md). Kiểm máy đủ điều kiện và quy trình đo trước khi xếp lịch |

**Mẫu kết luận gửi Product cho bộ số giả lập.** Tỷ lệ cùng mở hai trang trong nhóm xem chi tiết giảm từ 40% xuống 30%, trong khi số phiên-ngày chạm cả hai tăng từ 400 lên 450. Chưa xác định được ai dùng nút. Đề nghị kiểm tracking và phân rã nhóm chỉ xem chi tiết trước khi quyết định thử giao diện. Sau thử nghiệm, đo tỷ lệ mở so sánh theo lượt hiển thị đủ điều kiện và theo dõi lỗi tải trang.

[Tiếp theo · kiểm mẫu số bằng SQL](../03_Grain_And_Metrics/README.md) · [Mục lục LapLapTech](../README.md)
