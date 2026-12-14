# Tra công nghệ theo quyết định và lỗi cần bắt

Mỗi hàng là một tình huống thiết kế. Đọc cột lỗi trước khi chọn tool, sau đó mở tên chủ đề để xem cơ chế, sơ đồ và nguồn tham khảo. Các phương án cùng vai trò có thể thay thế nhau tùy yêu cầu. Bảng tổng hợp này không yêu cầu cài toàn bộ stack.


## Nghiệp vụ và dữ liệu vào

| Chủ đề | Trách nhiệm | Tình huống dễ sai | Bằng chứng cần tìm |
| --- | --- | --- | --- |
| [Quyết định](../../04_Data_Processing/00_ELT_Flow/manual/00_focus_question_and_insight.md) | Chọn người dùng và hạn quyết định | Sai kỳ so sánh làm thay đổi hành động | Chốt hai kỳ có cùng độ trưởng thành của dữ liệu |
| [Metric và grain](../../04_Data_Processing/00_ELT_Flow/manual/01_metrics_grain_contract.md) | Định nghĩa một dòng, khóa, đơn vị và thời điểm | Hai gói của A bị tính thành hai khách | Đếm tập account riêng tại từng mốc |
| [Ba domain](../../04_Data_Processing/00_ELT_Flow/manual/12_business_domains.md) | Phân biệt giao dịch, trạng thái và vòng đời | Đơn chưa giao mất khỏi mẫu | Đối chiếu số kiện đến hạn với cả ba nhóm trạng thái |
| [ELT và ETL](../../04_Data_Processing/00_ELT_Flow/manual/README.md) | Chọn ranh giới load và nơi chạy transform | Raw chứa trường bị cấm ở đích | Lọc trước load và lưu bằng chứng phạm vi đã loại |
| [Python](../../01_Foundation/01_Python/manual/README.md) | Trang đã tải → batch có checksum và cursor | Timeout sau ghi, trước cập nhật state | Phát lại cùng batch ID, so checksum và số khóa trước khi tiến cursor |
| [API và crawling](../../01_Foundation/03_API/manual/README.md) | Endpoint hoặc trang được phép → payload và biên phân trang | Token lặp, HTTP 200 nhưng body là trang lỗi | Dừng vòng lặp, kiểm loại nội dung và tổng nguồn, giữ quyền truy cập trong scope |
| [JSON · CSV · Parquet](../../02_Data_Storage/01_Data_Formats/manual/README.md) | Nhận schema, chuẩn hóa kiểu và giữ hàng lỗi | Mã 001 thành 1 hoặc số tiền bị đổi dấu thập phân | Đối chiếu schema và miền giá trị theo phiên bản, giữ byte gốc được phép |
| [Landing và object storage](../../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) | Batch bất biến → manifest đã commit | Một file tồn tại nhưng lô thiếu trang cuối | Chỉ đọc danh sách file từ manifest đủ trang và đúng checksum |
| [Watermark và lookback](../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) | Tập thay đổi → nhóm phải tính lại | R1 đến sau cửa sổ hoặc đổi kênh | Tìm khóa bị thiếu ngoài cửa sổ, rebuild nhóm cũ và mới |
| [DuckDB](../../02_Data_Storage/10_DuckDB/manual/README.md) | File Parquet → aggregate trên máy cá nhân | Glob đọc cả file retry | Chốt file theo release, kiểm scan và tổng line theo ngày |

## Mô hình, điều phối và phục vụ

| Chủ đề | Trách nhiệm | Tình huống dễ sai | Bằng chứng cần tìm |
| --- | --- | --- | --- |
| [SQL và PostgreSQL](../../01_Foundation/02_SQL/manual/README.md) | Quan hệ theo khóa → phép nối và cửa sổ phân tích | JOIN hai line với hai refund cho bốn dòng | Gom refund về line trước, kiểm cardinality và tie-break của ROW_NUMBER |
| [Clean và chuẩn hóa](../../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md) | Raw → typed rows và reject có mã lỗi | Đảo tháng với ngày vẫn parse được | Chọn mapping theo nguồn và phiên bản, cách ly giá trị mơ hồ |
| [Warehouse modeling](../../02_Data_Storage/03_Data_Warehouse/manual/README.md) | Facts → dimensions và mart | Hai khoảng hiệu lực của dimension cùng khớp | Kiểm đúng một phiên bản tại giờ giao dịch, tách unknown |
| [dbt](../../04_Data_Processing/01_dbt/manual/README.md) | source và ref → graph model, tests và artifacts | Model mới đúng nhưng mart downstream còn cũ | So selected nodes với descendants phải rebuild, đối chiếu run và input của artifact |
| [Airflow](../../03_Orchestration_And_Deployment/01_Airflow/manual/README.md) | Interval hoặc asset → task và bằng chứng theo lần chạy | Retry lấy ngày hiện tại thay cho kỳ bị lỗi | Cố định window và batch, kiểm output đã commit trước khi chạy lại |
| [Quality gate](../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) | Candidate → release được phép đọc | Test đạt nhưng thiếu partition | Đối chiếu tập ngày, tập khóa và control totals trước khi đổi active |
| [Looker](../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/README.md) | Model đã duyệt → Explore và measures | Measure tăng sau khi thêm dimension | So tổng trước và sau join theo cùng release, kiểm cache và khóa quan hệ |
| [Thiết kế hệ thống](../../05_System_Design_And_Ops/manual/README.md) | Ngân sách và SLO → kiến trúc được chọn | Đạt thời gian chạy nhưng trễ hạn BI | Đo lúc consumer đọc được và ghi lý do bỏ các phương án khác |

## Mở rộng compute và storage

| Chủ đề | Trách nhiệm | Tình huống dễ sai | Bằng chứng cần tìm |
| --- | --- | --- | --- |
| [Spark và PySpark](../../04_Data_Processing/02_Spark/manual/README.md) | DataFrame → physical plan và partitions | Một task dài hơn phần còn lại do hot key | So kích thước partition, shuffle, spill và số hàng trước khi đổi join |
| [Lakehouse](../../02_Data_Storage/04_Data_Lakehouse/manual/README.md) | Object store + metadata → bảng có phiên bản | Đọc file trực tiếp lẫn bản chưa commit | Ghim snapshot, kiểm cùng kết quả từ các reader |
| [Iceberg](../../02_Data_Storage/05_Iceberg/manual/README.md) | Data files → snapshot bảng | Hai writer sửa cùng tập dữ liệu | Đọc lại metadata sau conflict, kiểm điều kiện ghi và commit của từng bảng |
| [Lakekeeper](../../02_Data_Storage/06_Lakekeeper/manual/README.md) | Tên bảng → metadata thông qua REST catalog | Liệt kê được bảng nhưng không đọc được object | Kiểm quyền catalog và storage tách biệt bằng reader đúng phạm vi |
| [Trino](../../04_Data_Processing/05_Trino/manual/README.md) | SQL → stages trên nhiều connector | JOIN kéo toàn bộ dữ liệu qua mạng | Xem plan và lượng đọc từng nguồn, xác nhận pushdown và mốc as-of |
| [Databricks](../../04_Data_Processing/04_Databricks/manual/README.md) | Job và catalog → output theo quyền và lịch | Notebook chạy được, job dùng identity khác | Xác minh quyền của job, version nguồn, thời gian chờ compute và release |
| [BigQuery](../../02_Data_Storage/07_BigQuery/manual/README.md) | Bảng phân vùng → mart SQL | Quét cả năm để sửa một ngày | So byte ước tính và sau chạy, kiểm đủ partition bị tác động |
| [Amazon Redshift](../../02_Data_Storage/08_Redshift/manual/README.md) | File theo lô → staging rồi hợp nhất | Một số slice nhận phần lớn dữ liệu | Đo phân bố và chi phí di chuyển, kiểm file đã nạp cùng khóa staging |
| [ClickHouse](../../02_Data_Storage/09_ClickHouse/manual/README.md) | Event → bảng phục vụ truy vấn OLAP | Hai phiên bản cùng hiện trước background merge | Đối chiếu theo bản thắng ở query time, thử lại với hai version cùng khóa |

## Sự kiện, ML và vận hành

| Chủ đề | Trách nhiệm | Tình huống dễ sai | Bằng chứng cần tìm |
| --- | --- | --- | --- |
| [CDC](../../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md) | Snapshot và log commit → current state | Xóa rồi replay dữ liệu cũ làm bản ghi xuất hiện lại | Giữ dấu xóa có version và kiểm tính liên tục của vị trí log |
| [Kafka và Redpanda](../../04_Data_Processing/03_Kafka/manual/README.md) | Event có key → log theo partition | Sink ghi xong nhưng offset chưa commit | Phát lại theo partition, dedup theo event ID, đối chiếu sink |
| [Flink](../../04_Data_Processing/06_Flink/manual/README.md) | Stream → state và cửa sổ theo event time | Một partition im lặng làm cửa sổ không đóng | Kiểm watermark từng input và policy cho dữ liệu đến sau khi đóng |
| [Feast](../../04_Data_Processing/07_Feast/manual/README.md) | Feature theo entity và thời điểm → train hoặc online | Feature được tạo sau thời điểm cần dự đoán | Kiểm cả thời điểm khả dụng, so offline và online trên cùng mẫu |
| [Great Expectations](../../05_System_Design_And_Ops/01_Data_Quality/manual/README.md) | Batch và quy tắc → validation result | Kiểm nhầm batch hoặc chỉ kiểm sample | Ghi batch ID, scope và severity kèm kết quả trước khi xét gate |
| [OpenLineage và DataHub](../../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/README.md) | Run và dataset → lineage, owner, impact | Hai cách đặt tên làm đứt đường tới BI | Chuẩn hóa namespace, đối chiếu một run thực với producer và consumer |
| [Git · Linux · Docker](../../01_Foundation/04_Git/manual/README.md) | Commit → image và process có giới hạn | Chạy local được nhưng container hết RAM hoặc mất file | Kiểm image digest, mount, exit code và đỉnh RAM cho cùng một lô |
| [GitHub Actions và Jenkins](../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) | Commit đã review → artifact được phát hành | Build lại mỗi môi trường cho ra bản khác | Đối chiếu digest qua các bước, diễn tập rollback code và dữ liệu riêng |
| [Grafana · Loki · Prometheus](../../05_System_Design_And_Ops/03_Observability/manual/README.md) | Metrics và log → điều tra run trễ | CPU thấp nhưng báo cáo cũ | Đo tuổi release và lag, truy log theo run ID, tránh label có quá nhiều giá trị |

Tổng hợp ngày 14/12/2026 theo các manual được liên kết. Xem thêm [dbt data tests](https://docs.getdbt.com/docs/build/data-tests), [Airflow best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html), [Spark SQL tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html), [Python CSV](https://docs.python.org/3/library/csv.html) và [PostgreSQL window functions](https://www.postgresql.org/docs/current/tutorial-window.html).
