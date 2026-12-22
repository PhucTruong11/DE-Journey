# LapLapTech và Stock_Prediction · vì sao hai pipeline chọn kiến trúc khác nhau?

**Vận hành** · [Ca trực LapLapTech](../../07_LapLapTech_Pipeline/09_Operations/README.md) · [Ca trực Stock_Prediction](../../08_Stock_Prediction/09_Operations/README.md)

**LapLapTech cần giữ 12 bảng mà dashboard đọc cùng một phiên công bố. Stock_Prediction cần biết một con số đến từ phản hồi nào, ở sàn nào và đã có trước giờ chốt hay chưa.** Ràng buộc đầu giải thích vai trò của giao dịch PostgreSQL. Ràng buộc sau giải thích vì sao giữ Raw, thời điểm nhận và từng phiên bản danh mục trước khi tính chỉ số.

Đối chiếu [LapLapTech ở `e6ac781`](../../07_LapLapTech_Pipeline/README.md) với [Stock_Prediction ở `b23dc73`](../../08_Stock_Prediction/README.md). Các vai trò người dùng và lý do chọn công cụ bên dưới là phân tích từ nhu cầu và mã nguồn. Các ví dụ số ở mục 2 dùng dữ liệu minh họa.

## 1. Domain quyết định câu hỏi nào đáng trả lời

| Góc nhìn | LapLapTech · hành vi sản phẩm | Stock_Prediction · Crypto & DeFi |
| --- | --- | --- |
| Đối tượng | Người truy cập, phiên, trang, laptop trong catalog | Tài sản, cặp spot USDT, sàn, chain hoặc giao thức |
| Người ra quyết định | Product cần ưu tiên sửa giao diện, kiểm tracking hay thu thêm dữ liệu | Nhóm nghiên cứu chọn tài sản cần giải thích thêm. Người vận hành quyết định chỉ số nào đủ điều kiện công bố |
| Business question | Sau khi xem chi tiết, bao nhiêu phiên đã mở trang so sánh? Có lý do để đổi nút không? | Trong các mã có hai kỳ phí đủ và cùng phạm vi, mã nào có biến động giá và phí trái chiều trong tuần? |
| Điều đã đo được | Có chạm cả hai trang trong phiên-ngày. Silver còn thời điểm để dựng thứ tự theo giờ server nhận | Giá đóng từng sàn, trạng thái phí theo kỳ, thời điểm nhận, độ lệch giữa các nguồn |
| Bằng chứng còn thiếu | Hiển thị nút, click đúng nút, thiết bị được so, nhóm đối chứng. Không có sổ đơn để kết luận doanh thu | Biên kỳ phí, mapping ổn định và bản ghi đã biết tại thời điểm chốt. Gold và báo cáo phân kỳ còn ở mức thiết kế |

Một câu hỏi dễ nhầm ở LapLapTech là “máy nào được xem nhiều?”. Cần lấy ID laptop trong sự kiện, tránh lấy thông tin thiết bị dùng để truy cập. Ở Stock, “phí của token nào?” đòi hỏi xác định token đang đại diện cho giao thức hay cả chain. Hai lỗi này đều có thể cho ra phép JOIN hợp lệ về kiểu dữ liệu.

## 2. Insight thay đổi ra sao khi kiểm lại mẫu số?

### LapLapTech · tỷ lệ giảm trong khi số phiên so sánh tăng

Trong [ví dụ hai kỳ](../../07_LapLapTech_Pipeline/02_Business_Questions_And_Insights/README.md), gọi D là tập phiên-ngày có xem chi tiết và C là tập có mở so sánh.

| Kỳ | Có D | Có C | Có cả D và C | Chỉ D | Chỉ C | Tỷ lệ cùng chạm trên D |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Trước | 1.000 | 500 | 400 | 600 | 100 | 40% |
| Sau | 1.500 | 650 | 450 | 1.050 | 200 | 30% |

Số phiên chạm cả hai tăng 50, còn mẫu số tăng 500. **Tỷ lệ giảm 10 điểm phần trăm** dù số phiên mở so sánh tăng. Khoanh vùng 450 phiên chỉ xem chi tiết tăng thêm theo kênh truy cập và phiên bản giao diện. Đồng thời kiểm 100 phiên chỉ mở so sánh tăng thêm có đến từ link trực tiếp hay thiếu tracking.

Nếu cần đo thứ tự, [SQL phiên-ngày](../../07_LapLapTech_Pipeline/03_Grain_And_Metrics/README.md) cho một phản ví dụ nhỏ. Trong 4 phiên có chi tiết, 3 phiên chạm cả hai nhưng chỉ 1 phiên có so sánh sau chi tiết. Kết quả từ 75% xuống 25% khi đổi câu hỏi. Muốn quyết định thay nút, bước tiếp theo là đo exposure và thử nghiệm có đối chứng.

### Stock_Prediction · phí có thật sự giảm 40%?

Trong [ví dụ hai kỳ phí](../../08_Stock_Prediction/02_Business_Questions_And_Insights/README.md), giá đóng tăng từ 100 lên 112 USDT. Phí 7 ngày kỳ trước là 1.000 USD, kỳ này thấy 600 USD.

| Bằng chứng đi cùng số 600 | Cách diễn giải | Hành động |
| --- | --- | --- |
| Hai tổng đều `ok`, cùng thực thể, hai kỳ liền nhau và đã biết trước giờ chốt | Giá tăng 12%, phí giảm 40% | Đưa vào danh sách điều tra, so với nhóm ngành và kiểm tra thay đổi biểu phí |
| Chỉ là tổng phần quan sát được, trạng thái `partial` | Nếu phần còn thiếu là 500 USD, tổng sẽ là 1.100 USD, tăng 10%. Ngay cả chiều biến động vẫn chưa biết | Để tổng và tăng trưởng là NULL. Giữ báo cáo giá độc lập và nêu thành phần thiếu |
| Lần nhận đầu tiên sau giờ chốt | Tại thời điểm ra quyết định chưa biết số 600 | Tách phiên báo cáo sửa sau khỏi bản đã công bố trước đó |

Trong [nghiệm thu 05/12](../../08_Stock_Prediction/07_Quality_And_Recovery/README.md), 197/197 task có cấu hình đạt, nhưng chỉ 243/350 ô metric đầy đủ. Ở LapLapTech phải lấy giao **của hai hành vi trong một phiên-ngày**. Ở Stock phải lấy giao **của các mã đủ bằng chứng ở cả hai kỳ**. Đếm task chạy xong không trả lời được hai câu hỏi đó.

## 3. Grain, khóa và đồng hồ phải thống nhất trước khi JOIN

| Lớp | LapLapTech | Stock_Prediction |
| --- | --- | --- |
| Bản ghi gốc | Event theo `id` và năm bảng snapshot danh mục | Phản hồi HTTP có checksum và receipt, có thể bao gồm nhiều mã hoặc nhiều nến |
| Dòng dùng cho phân tích | `session_id × ngày VN` cho tỷ lệ. Khi phân tích máy, tách thêm ID laptop | `symbol × venue × interval × bar_ts` cho nến. `symbol × snapshot_dt` cho snapshot rộng gồm 7 metric |
| Đồng hồ | Ngày theo `Asia/Ho_Chi_Minh` từ giờ server nhận. Phiên qua nửa đêm có thể thành hai phiên-ngày | `bar_ts` là giờ mở UTC, chỉ dùng nến đóng. Ngày snapshot dựa trên thời điểm nhận. Giờ công bố có thể muộn hơn cả hai |
| Bẫy nhân dòng | Một phiên có hai laptop tạo hai dòng ở bảng chi tiết máy. Cộng lại sau JOIN sẽ nhân KPI phiên | Lúc 00:00 có thể cùng tồn tại Binance 1h, Binance 1d và OKX 1d. Nối snapshot bằng mã và ngày có thể lặp phí ba lần hoặc hơn |
| Cách tự kiểm | Gộp về một dòng mỗi phiên-ngày trước khi tính tỷ lệ, đếm lại khóa trước và sau JOIN | Chọn một khung và sàn chính, tách đối soát OKX, ghép một phiên bản mapping có hiệu lực và một snapshot đủ điều kiện |

**Cùng thời điểm 17:01 UTC ngày 20/05** là 00:01 ngày 21/05 tại Việt Nam. Một sự kiện LapLapTech lúc này đã thuộc ngày 21. Trên thị trường, nó vẫn nằm trong giờ mở 17:00 UTC ngày 20, và chính nến giờ đó còn chưa đóng. Cắt dữ liệu bằng ngày local của máy chạy sẽ làm sai ít nhất một báo cáo.

## 4. Kiến trúc và ranh giới công bố

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TB
  subgraph L["LapLapTech · phục vụ dashboard"]
    direction TB
    LA["ClickHouse · danh mục và event"] --> LB["Python · đọc block và COPY"]
    LB --> LC["PostgreSQL · Raw, Bronze, Silver"]
    LC --> LD["dbt-postgres · 12 bảng Gold ứng viên"]
    LD --> LE{"Đối soát đạt?"}
    LE -->|Có| LF["Một giao dịch công bố 12 bảng"]
    LE -->|Không| LG["Giữ Gold đã công bố"]
    LF --> LH["Streamlit · đọc cùng snapshot"]
    LG --> LH
  end
  subgraph S["Stock_Prediction · chuẩn bị dữ liệu nghiên cứu"]
    direction TB
    SA["Binance, OKX và DefiLlama"] --> SB["Python · Raw, receipt và checksum"]
    SB --> SC["PyArrow · Bronze Parquet theo ngày"]
    SC --> SD["Audit file và khóa"]
    SD --> SE["PostgreSQL · trạng thái theo task"]
    SC --> SF["DuckDB · view Bronze và bảng Silver"]
    SG["Seed → snapshot SCD2"] --> SF
    SF -.-> SH["Dự kiến · Gold, Serving và báo cáo"]
  end
```

**Thử dừng giữa lúc ghi.** Với [LapLapTech](../../07_LapLapTech_Pipeline/05_System_Architecture/README.md), lỗi khi thay bảng Gold thứ 12 trước commit cho phép rollback cả lần công bố. Các bảng Raw đã commit riêng vẫn có thể mới hơn. Với [Stock](../../08_Stock_Prediction/05_System_Architecture/README.md), lỗi sau khi thay file nhưng trước khi cập nhật state có thể để lại file mới với watermark cũ. Cần đọc lại đúng khóa và kiểm tra trùng khi retry. Nếu tương lai có nhiều báo cáo cùng đọc lake, cần thêm quy ước phiên công bố nhất quán.

### Cùng là backfill, vì sao kết quả ở Silver khác nhau?

- **LapLapTech** — [Raw và Silver có hai mốc MAX riêng](../../07_LapLapTech_Pipeline/06_Ingestion_And_Modeling/README.md). Với MAX Silver 10:30 và lookback mặc định 2 giờ, event 08:15 vừa được bù về Raw nằm trước mốc 08:30. Kiểm tra ID ở Silver và dựng lại phạm vi phụ thuộc, kể cả Gold sau đó.
- **Stock_Prediction** — [Silver so thời điểm nhận theo khóa](../../08_Stock_Prediction/06_Ingestion_And_Modeling/README.md). Nến 08:00 đã có ở Silver được sửa tại Bronze với receipt 12:00 mới hơn thì vẫn được chọn. Nếu ingestion chưa đọc lại khoảng cũ, Silver không có bản mới để so. Kiểm tra lần lượt Raw, Bronze và receipt ở Silver.

## 5. Vì sao chọn tech stack khác nhau?

| Quyết định | Lý do ở LapLapTech | Lý do ở Stock_Prediction | Khi nào xem xét lại? |
| --- | --- | --- | --- |
| Thu thập bằng Python | ClickHouse là nguồn sẵn có. Đọc theo block và COPY sang PostgreSQL để chủ động truy vấn lại | HTTPX xử lý phân trang, 429 và quy ước đóng nến từng sàn. Raw giữ phản hồi gốc để chạy lại mà không gọi API | Khi đổi connector, thử mất trang, trùng khóa và thay schema trên mẫu đã biết |
| Lưu dữ liệu phân tích | PostgreSQL vừa chạy SQL vừa công bố nhiều bảng trong một giao dịch. Đổi lại phải trả chi phí ghi lại Gold | Parquet tách theo ngày, DuckDB đọc cột ngay trên máy. PostgreSQL giữ trạng thái nạp. Sửa một mã có thể phải ghi lại file cả ngày | Đo byte ghi lại, thời gian chờ khóa, thời gian truy vấn và nhu cầu nhiều writer |
| Biến đổi bằng dbt | dbt-postgres dựng các quan hệ từ Raw tới Gold ứng viên. Đối soát là điều kiện trước khi công bố | dbt-duckdb đọc Parquet qua macro, tạo Silver incremental và dimension. Snapshot lưu thay đổi danh mục | Nếu quét Bronze tốn thời gian, đo số phân vùng thực đổi và thử manifest trước khi thêm compute |
| Điều phối | Airflow và Cosmos thể hiện phụ thuộc theo model, tách retry và bước publish. Đổi lại có chi phí khởi động task | Job batch đã có CLI, watermark và khóa. DAG trong phiên bản tham chiếu kiểm tra nền tảng. Lịch trong cấu hình chưa chứng minh có DAG nạp chạy tự động | Khi có hạn báo cáo và nhiều job phụ thuộc, đo thời gian chờ, lỗi cần can thiệp và chi phí điều phối |
| Phục vụ | Streamlit đọc Gold bằng quyền đọc, có cache. Kiểm cả tuổi dữ liệu và tuổi cache | Báo cáo liên kỳ cần chốt thời điểm khả dụng và độ phủ trước khi xây Serving | Khi tăng người đọc, thử tải đồng thời trên cùng tập truy vấn, kiểm thời gian phản hồi và phiên dữ liệu |

### Nếu đổi stack cho nhau

**LapLapTech chuyển sang DuckDB và Parquet** có thể hợp với một người đọc bản xuất cuối ngày. Nếu giữ yêu cầu năm tab đọc đồng nhất, phải thiết kế lại cách xuất đủ 12 bảng vào một phiên bất biến, kiểm xong mới đổi phiên và giữ khả năng quay lại. Chi phí cần so là thời gian tạo bản xuất và độ trễ truy vấn so với giao dịch PostgreSQL hiện có.

**Stock dồn tất cả vào PostgreSQL** có thể hợp nếu nhiều dịch vụ cần tra cứu đồng thời. Để đánh giá, thử phục vụ một bảng ngày đã duyệt từ Silver và giữ Raw riêng cho replay. So thời gian nạp, dung lượng, độ trễ truy vấn và khả năng dựng lại dữ liệu tại giờ chốt. Nếu bottleneck là hạn mức API hoặc thiếu thành phần phí, đổi engine không giải quyết được nguyên nhân đó.

## Đọc hai dự án theo cùng một câu hỏi

| Câu hỏi | LapLapTech | Stock_Prediction |
| --- | --- | --- |
| Ai và cái gì được đo? | [Domain](../../07_LapLapTech_Pipeline/01_Domain/README.md) | [Domain](../../08_Stock_Prediction/01_Domain/README.md) |
| Khi nào được cộng hoặc chia? | [Phiên và máy](../../07_LapLapTech_Pipeline/03_Grain_And_Metrics/README.md) | [Nến và snapshot](../../08_Stock_Prediction/03_Grain_And_Metrics/README.md) |
| Đâu là chi phí của stack? | [Warehouse và Cosmos](../../07_LapLapTech_Pipeline/04_Tech_Stack/README.md) | [Lake và benchmark](../../08_Stock_Prediction/04_Tech_Stack/README.md) |
| Có thể tin bản mới chưa? | [Đối soát và publish](../../07_LapLapTech_Pipeline/07_Quality_And_Recovery/README.md) | [Độ phủ và replay](../../08_Stock_Prediction/07_Quality_And_Recovery/README.md) |
| Khi nào đổi thiết kế? | [Giới hạn dashboard](../../07_LapLapTech_Pipeline/08_When_To_Change/README.md) | [Giới hạn hệ thống nghiên cứu](../../08_Stock_Prediction/08_When_To_Change/README.md) |

[Tiêu chí chọn stack cho dự án mới](../manual/06_selecting_a_stack.md) · [Lộ trình DE](../../DE_Hub/README.md) · [Thư viện](../../README.md)
