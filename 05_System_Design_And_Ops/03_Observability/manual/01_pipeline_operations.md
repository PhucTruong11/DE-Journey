# Trực vận hành · từ cảnh báo đến xác nhận người dùng đã đọc đúng

**07:30, trang báo cáo vẫn ghi ngày hôm kia.** Trước khi quyết định chạy lại, ghi ngày người dùng cần, giờ và múi giờ, bộ lọc, phiên đang hiển thị và thời điểm cuối biết chắc dữ liệu đúng. Cùng triệu chứng có thể đến từ nguồn chậm, tắc lịch, kiểm định chặn, cache hoặc đơn giản là chọn sai ngày.

## 1. Bắt đầu từ điểm đọc

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Người dùng thấy dữ liệu cũ"] --> B{"Reader trực tiếp thấy đúng phiên?"}
  B -->|Có| C["Kiểm cache, bộ lọc, thời gian và quyền BI"]
  B -->|Không| D{"Đã commit phiên mới?"}
  D -->|Có| E["Kiểm schema, endpoint, replica và snapshot đọc"]
  D -->|Chưa| F{"Ứng viên vượt các phép kiểm bắt buộc?"}
  F -->|Có| G["Tra publisher, khóa và biên bản giao dịch"]
  F -->|Không| H{"Nguồn đã giao đủ?"}
  H -->|Có| I["Đối chiếu lần đầu mất khóa trong pipeline"]
  H -->|Chưa| J["Xác minh hạn nguồn, giữ kỳ cũ và thông báo"]
  H -->|Chưa biết| K["Xin bằng chứng nguồn, không kết luận đủ"]
```

Bắt đầu bằng dữ liệu người dùng được phép xem. Bằng chứng nội bộ như trạng thái writer hoặc bảng ứng viên cần người có quyền tương ứng cung cấp. Gặp từ chối truy cập thì ghi nhận giới hạn, không mở rộng quyền trong lúc chẩn đoán.

## 2. Đánh giá độ trễ theo từng đồng hồ

Ví dụ giả lập một batch ngày D, hạn 07:30 ngày D+1 theo giờ Việt Nam. Các mốc dưới đây đều thuộc ngày D+1.

| Mốc | Giờ | Khoảng từ mốc trước | Người cần xem |
| --- | --- | ---: | --- |
| Nguồn hoàn tất theo hợp đồng | 06:50 | — | Chủ nguồn |
| Lịch dự kiến | 07:00 | 10 phút | Người thiết kế lịch |
| Worker bắt đầu | 07:09 | 9 phút | Điều phối |
| Raw bền vững | 07:14 | 5 phút | Ingestion |
| Ứng viên đã kiểm | 07:22 | 8 phút | Modeling và chất lượng |
| Commit phiên mới | 07:24 | 2 phút | Warehouse |
| Reader trên dashboard thấy đúng | 07:36 | 12 phút | BI |

Từ lịch tới commit mất 24 phút, nhưng từ lịch tới người đọc mất 36 phút. Báo cáo trễ **6 phút**. Nếu chỉ đo thời gian chạy worker tới commit, số 15 phút che cả hàng đợi và thời gian sau commit. Kiểm dấu thời gian tạo cache, truy vấn mới và múi giờ trước khi kết luận 12 phút là do cache. Nếu chỉ lấy mẫu mỗi 5 phút, 07:36 là thời điểm đầu tiên quan sát được, chưa phải thời điểm chính xác phiên đổi.

### Chọn phép đo có mẫu số rõ ràng

| Chỉ số đề xuất | Định nghĩa | Cạm bẫy |
| --- | --- | --- |
| Tỷ lệ đúng hạn | Số kỳ đọc được đúng và đủ trước hạn / tổng kỳ phải giao | Thiếu hẳn một run vẫn phải có kỳ đó trong mẫu số |
| Độ phủ khóa | Số khóa kỳ vọng xuất hiện duy nhất và hợp lệ / số khóa kỳ vọng | Chỉ đếm tổng dòng có thể bỏ qua thiếu và trùng bù nhau |
| Tuổi bản đang phục vụ | Giờ quan sát trừ mốc dữ liệu đã xác nhận đầy đủ | MAX event mới có thể che khoảng trống trước đó |
| Độ trễ truyền tới người đọc | Lần đầu đọc đúng phiên trừ lúc commit | Dùng cùng phiên, cùng timezone và cùng phạm vi quyền |
| Thời gian khôi phục | Từ phát hiện đến lúc người đọc xác nhận bản đúng | Worker chạy lại xong chưa khép sự cố |

Ví dụ 30 kỳ phải giao có 28 đúng hạn, 1 trễ, 1 chưa hề chạy. Tỷ lệ đúng là 28/30 = 93,33%. Nếu chỉ nhìn 29 run đã xuất hiện, kết quả thành 96,55%. Khi chưa có lịch kỳ vọng, hiển thị “chưa xác định” và nêu lý do.

## 3. Nối Grafana, Prometheus, Loki và lineage

Thiết kế dưới đây dành cho hệ thống có giám sát tập trung. Với máy local có thể bắt đầu từ báo cáo run, log có cấu trúc và một bảng các kỳ phải giao.

1. **Prometheus** — lưu timestamp lần công bố thành công, thời lượng các stage và tổng lỗi theo nhóm nguyên nhân. Một bộ quan sát độc lập so với lịch giao để nhận ra job không khởi động. [Hướng dẫn instrumentation](https://prometheus.io/docs/practices/instrumentation/) phân biệt nhu cầu đo của batch và hệ thống xử lý liên tục.
2. **Grafana** — trang đầu hiển thị kỳ phải giao, phiên đang phục vụ, độ phủ và độ trễ. Trang hai tách thời gian chờ, chạy, kiểm và đọc. Cho phép chuyển sang log trong cùng cửa sổ và cùng project.
3. **Loki** — chọn nhãn ít giá trị như project, môi trường và stage. Để run ID, attempt, khóa lô và snapshot ID trong trường log có cấu trúc. Tránh đưa payload, token, ID người dùng vào log. [Loki giải thích cách chọn nhãn](https://grafana.com/docs/loki/latest/get-started/labels/).
4. **OpenLineage và DataHub** — nếu đã thu được quan hệ đọc/ghi, dùng [lineage](../../02_Lineage_And_Catalog/manual/README.md) để liệt kê bảng và dashboard có thể bị ảnh hưởng. Kiểm phiên và thời gian thực tế của từng consumer trước khi thông báo phạm vi.

### Phân loại mức ảnh hưởng

| Tình huống | Hành động đầu tiên | Điều kiện khép lại |
| --- | --- | --- |
| Số sai đã được sử dụng | Xác định phiên, kỳ, người nhận và quyết định bị ảnh hưởng. Theo quy trình được duyệt để hạn chế sử dụng | Đã công bố bản sửa, đối soát lại và thông báo rõ chênh lệch |
| Kỳ mới trễ, kỳ cũ còn đúng | Hiện ngày cuối đã duyệt, ước lượng thời gian cập nhật lại | Đọc được kỳ mới bằng cùng quyền và bộ lọc |
| Một nguồn phụ thiếu, chỉ số chính vẫn đủ | Gắn cờ đúng trường hoặc nhóm bị thiếu, nêu độ phủ | Đã bổ sung hoặc đã xác nhận giới hạn với người sử dụng |
| Chỉ hạ tầng cảnh báo | Kiểm khả năng trễ hạn, xu hướng retries và tài nguyên | Hết nguy cơ và có bằng chứng người đọc vẫn nhận đúng số |

## 4. Ghi biên bản đủ để bàn giao

> **Ví dụ minh họa · Báo cáo ngày D**
> Lúc 07:30 dashboard còn bản R50. Reader trực tiếp thấy R51 đã commit lúc 07:24. Cùng bộ lọc trên dashboard lần đầu thấy R51 lúc 07:36. Tử số, mẫu số và ngày khớp giữa hai điểm đọc. Chưa tái hiện được nguyên nhân trễ sau commit. Không chạy lại ingestion. Người phụ trách BI sẽ đối chiếu thời điểm tạo cache và lần truy vấn kế tiếp.

Bổ sung định danh run, phiên mã, interval, số khóa lệch trước/sau và thay đổi đã được duyệt nếu có. Khi giao lại ca, tách các điều đã xác nhận khỏi giả thuyết. Nếu chỉ khôi phục được số hiện tại, ghi rõ khoảng lịch sử chưa phục hồi.

[Điều tra LapLapTech](../../../07_LapLapTech_Pipeline/09_Operations/README.md) · [Điều tra Stock](../../../08_Stock_Prediction/09_Operations/README.md) · [Observability](README.md) · [Bản đồ các bước](../../../04_Data_Processing/00_ELT_Flow/manual/12_stack_handoffs.md)
