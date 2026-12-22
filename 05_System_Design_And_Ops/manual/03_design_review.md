# Chọn kiến trúc từ yêu cầu đến chi phí và độ tin cậy

Bắt đầu bằng một trang quyết định. Ghi chủ sở hữu, hành động nếu kết quả thay đổi, đơn vị đo, nguồn chuẩn, grain, độ trễ chấp nhận, thời gian lưu và giới hạn chi phí. Mỗi thành phần mới phải giải thích được sự cố hoặc giới hạn nào nó giải quyết.

## Ước tính trước khi chọn engine

Giả định 2 triệu sự kiện/ngày, 600 byte mỗi sự kiện trước nén, lưu 90 ngày. Dữ liệu gốc khoảng 1,2 GB/ngày và 108 GB trong 90 ngày theo hệ thập phân. Đó chưa gồm bản sao, log, index, intermediate và vùng tạm. Tốc độ trung bình khoảng 23 sự kiện/giây. Đỉnh gấp 20 lần là khoảng 463 sự kiện/giây, cần đo bằng profile nguồn.

- Đọc lại 90 ngày mỗi giờ tốn tối đa khoảng 2.592 GB dữ liệu logic mỗi ngày theo giả định quét đủ. Chỉ đọc 3 ngày mỗi giờ tương ứng 86,4 GB. Đây là ước lượng so sánh, không phải byte tính phí. Cần cộng phần đọc để sửa nhóm lịch sử và kiểm tra đối soát.
- Nếu mất nguồn 2 giờ ở tốc độ trung bình, tồn khoảng 166.667 bản ghi. Muốn bắt kịp trong 30 phút trong khi vẫn nhận dữ liệu mới, cần xử lý khoảng 116 bản ghi/giây ở tải trung bình. Thử cả tình huống trùng giờ cao điểm.
- Nếu 1% cập nhật lùi quá 3 ngày, cửa sổ 3 ngày chỉ là tối ưu đọc. Thêm change log hoặc đối soát định kỳ có cơ chế phát hiện và sửa phần ngoài cửa sổ.

## Chọn nhánh theo điểm nghẽn

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Câu hỏi và hạn ra quyết định"] --> B{"Có được lưu raw ở đích?"}
  B -->|Không| C["ETL lọc và biến đổi trước load"]
  B -->|Có| D["ELT giữ input và dựng candidate"]
  C --> E{"Nguồn và đích đáp ứng hạn bằng batch?"}
  D --> E
  E -->|Có| F["Batch theo lô và đối soát"]
  E -->|Không| G["Đo nút thắt rồi cân nhắc CDC hoặc stream"]
  F --> H["Một định nghĩa metric và release"]
  G --> H
  H --> I["Kiểm lại từ góc nhìn consumer"]
```

| Nhu cầu | Ghép stack tham khảo | Điều phải chứng minh trước khi mở rộng |
| --- | --- | --- |
| Laptop, báo cáo mỗi sáng | Python → Parquet → DuckDB → file kết quả | Một writer, input bất biến, đủ ổ tạm và replay được |
| Nhiều analyst đọc mart | Python → PostgreSQL hoặc BigQuery hoặc Redshift → dbt → Looker | Phân quyền, tổng qua join, lượng quét và tải đồng thời |
| Nhiều engine cùng đọc lake | Object storage → Iceberg qua Lakekeeper → Spark ghi, Trino đọc | Cùng catalog, tương thích tính năng, xung đột commit và dọn snapshot |
| Team muốn nền tảng quản lý tập trung | Databricks với compute, bảng và catalog đã chọn | Đo thời gian khởi động, chi phí idle và phân quyền dữ liệu |
| Cảnh báo ngay, báo cáo cần chốt | Kafka → Flink → ClickHouse, nhánh archive để đối soát | Thử gửi trễ, retry và sửa kết quả tạm khi batch chốt |
| ML đọc lịch sử lẫn online | Mart feature → Feast → offline / online | Giờ feature khả dụng, parity theo entity và TTL |

ELT hữu ích khi đích đủ compute, cho phép giữ input và có nhiều cách diễn giải cần tính lại. ETL hợp lý khi phải bỏ trường nhạy cảm trước ranh giới lưu trữ hoặc đích chỉ nhận bản đã chuẩn hóa. Có thể lọc trước, lưu phần được phép rồi tiếp tục ELT. Chọn batch hay streaming theo hạn quyết định và khả năng nguồn.

## Tách trách nhiệm vận hành

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  subgraph DATA["Dữ liệu"]
    A["Input đã chốt"] --> B["Candidate r18"] --> C{"Gate"} -->|Đạt| D["active = r18"]
    C -->|Lỗi| E["active vẫn là r17"]
  end
  F["Airflow hoặc runner"] -.-> B
  F -.-> C
  G["Git và CI kiểm code"] -.-> F
  C -.-> H["Run ledger và bằng chứng chất lượng"]
  B -.-> I["OpenLineage tới DataHub"]
  H -.-> J["Metrics và logs tới Grafana"]
```

Dùng danh tính riêng cho ingest, transform, publish và BI. Ingest chỉ ghi vùng landing được cấp. BI đọc view đã duyệt và chỉ thấy cột cần thiết. Không đưa token, địa chỉ khách hoặc payload vào log. Bảng mapping nhạy cảm có owner và hạn lưu riêng. Khi replay, áp lại quy tắc loại dữ liệu đã hết quyền sử dụng trước khi cấp quyền đọc.

## Mục tiêu dịch vụ có thể đo được

Giả định báo cáo phải đủ tập nguồn ngày D, đúng tổng, truy vấn được trước 07:00 ngày D+1 theo giờ Việt Nam. Đo từ consumer bằng phép đọc bản đang phục vụ. Mẫu số gồm mọi kỳ phải giao, kể cả kỳ không có run. Mười retry cho cùng một ngày vẫn chỉ là một kỳ.

Mục tiêu 99% trong 100 kỳ cho phép tối đa 1 kỳ không đạt. Một lần trễ và một lần đúng giờ nhưng sai tổng cho 98/100. Không đổi hai kỳ lỗi thành thành công khi repair xong. Theo dõi thời gian khôi phục riêng. Nếu dữ liệu mất tối đa cho phép là một lô và hạn khôi phục là 60 phút, thử phục hồi manifest, state và release trong môi trường cô lập rồi đo cả thời gian xác minh.

## Khi dashboard sai dù DAG thành công

1. Ghi lại release ID, phiên bản metric, query, múi giờ và bộ lọc consumer. So cùng as-of để loại chênh hợp lệ do sửa muộn.
2. So khóa hai phía và control totals theo nhóm nhỏ nhất bị lệch. Tìm source thiếu, join nhân dòng, thay đổi định nghĩa hoặc cache BI cũ.
3. Nếu release đã sai, trỏ về release tốt còn tương thích, ghi rõ độ cũ và phạm vi ảnh hưởng. Nếu chỉ candidate sai, giữ nó ngoài serving.
4. Sửa tại ranh giới đầu tiên bị sai, replay cả nhóm cũ và mới. Đối chiếu tổng, key, số reject và đọc lại từ BI trước khi đóng incident.

Đọc tiếp [cách chọn stack, thử tải và tính chi phí](06_selecting_a_stack.md) hoặc [bảng kiểm từng công nghệ](04_stack_decisions.md). Các con số là giả định thiết kế. Đối chiếu 14/12/2026 với [Google SRE về SLI, SLO và error budget](https://sre.google/workbook/implementing-slos/) và [Kimball về thiết kế theo quy trình kinh doanh](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/).
