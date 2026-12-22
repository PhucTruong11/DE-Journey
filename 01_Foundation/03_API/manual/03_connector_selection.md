# 03 · Chọn cách lấy dữ liệu theo hợp đồng nguồn

**Câu hỏi kiến trúc.** Cần lấy đơn đã sửa và hoàn tiền để chốt báo cáo trước 07:00. Một connector giúp chuyển dữ liệu. Người thiết kế vẫn phải xác định nó nhìn thấy những thay đổi nào, khi nào lô được xem là đủ và cách khôi phục khi mất trạng thái đọc.

## Core · tách cách đọc khỏi cách ghi

| Cách đọc | Đích nhận | Điểm yếu và cách kiểm |
| --- | --- | --- |
| Ảnh chụp đầy đủ | Lưu phiên bản lô, tạo bảng hiện tại từ lô đã duyệt | Chỉ suy ra mất khóa khi có chứng cứ snapshot đủ và cùng quyền, cùng bộ lọc |
| Theo `updated_at` | Ghi thêm các lần nhận, chọn trạng thái mới nhất theo khóa | Timestamp trùng hoặc sửa lùi. Đọc chồng biên, so phiên bản và đối soát ngoài cửa sổ |
| Theo log thay đổi (CDC) | Lưu operation và thứ tự, dựng current kể cả dấu xóa | Phải nối được snapshot với log, kiểm thời gian giữ log và chính sách xóa |
| Báo cáo API đã tổng hợp | Thay lại nhóm ngày × kênh cho phạm vi đã chốt | Không thể phục hồi event từ tổng. Khi nhóm biến mất, chỉ upsert các nhóm còn lại sẽ giữ số cũ |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  S["Nguồn và quyền đọc"] --> E["Trích theo cửa sổ đã chốt"]
  E --> L["Landing theo batch và lần nhận"]
  L --> C{"Đủ trang và ghi bền?"}
  C -->|Chưa| R["Đọc lại phạm vi thiếu"]
  R --> E
  C -->|Đủ| W["Lưu mốc đọc khôi phục được"]
  C -->|Đủ| M["Chọn version theo khóa"]
  M --> Q{"Đối soát tập khóa và tổng"}
  Q -->|Đạt| P["Công bố phiên bản"]
  Q -->|Lệch| H["Giữ phiên bản cũ"]
```

Đây là thiết kế khi **raw đã commit và đọc lại được**. Nếu connector ghi thẳng vào current, cần biết thao tác ghi và checkpoint có cùng bảo đảm hay không. Không tự suy ra có kho raw từ một dòng log đồng bộ thành công.

## Chọn theo phần mình muốn kiểm soát

| Tình huống | Phương án tham khảo | Thứ cần xem trước khi dùng |
| --- | --- | --- |
| OAuth riêng, phân trang lồng nhau, cần biên nhận từng trang | [Python và HTTP](01_http_to_raw_contract.md) | Quản token, retry có giới hạn, bộ nhớ, checksum, phiên bản API và trang cuối |
| Nguồn tùy biến bằng Python, cần quản lý cursor theo resource | [dlt và cursor](https://dlthub.com/docs/general-usage/incremental/cursor) | Field tăng theo sửa đổi, key xử lý biên, vị trí state và cách nạp lại một phạm vi |
| Nhiều cặp nguồn và đích có connector | [Airbyte và chế độ đồng bộ](https://docs.airbyte.com/platform/using-airbyte/core-concepts/sync-modes) | Đọc incremental bằng cursor hay CDC, cách ghi append hoặc dedup, hỗ trợ cụ thể của cặp nguồn và đích |
| Nguồn SaaS cần dịch vụ quản lý | [Fivetran và soft delete](https://fivetran.com/docs/core-concepts/syncoverview/sync-modes/soft-delete) | Cơ chế phát hiện xóa của **từng nguồn**, lịch đồng bộ, quyền tài khoản và chi phí đồng bộ lại |
| Website được phép thu thập, không có API tương đương | [Crawl và scrape](02_crawling_and_source_collection.md) | Danh sách trang kỳ vọng, phiên bản parser và tỷ lệ thiếu trường. Trang mất chưa chứng minh sản phẩm ngừng bán |

## Advanced · phép thử trước khi thay connector

Giả sử nguồn đầy đủ một shop có O1 v1 = 100 và O2 v1 = 40 nghìn VND cùng `updated_at` 10:00 UTC. Trang một chỉ chứa O1. Cursor đặt thành `> 10:00` sẽ bỏ O2 khi khởi động lại. Nếu nguồn hỗ trợ sắp ổn định và chốt snapshot, tiếp tục theo cặp thời gian và ID trong snapshot đó. Khi nguồn còn biến động, phải xét cập nhật cùng timestamp cho chính O1, lấy lại vùng biên và kiểm phiên bản.

| Lần nhận | Kết quả mong đợi ở current | Bằng chứng cần giữ |
| --- | --- | --- |
| Nhận lại O1 v1 và đủ O2 v1 | 2 đơn, 140 nghìn | Biên trang, khóa, checksum và ID lô |
| O1 v2 = 80 đến muộn, tiếp theo là O1 v1 cũ | 2 đơn, 120 nghìn | Thứ tự version từ nguồn. Cùng version khác nội dung phải dừng để tra |
| O2 v2 xóa theo quy ước hủy đã duyệt | 1 đơn, 80 nghìn | Tombstone hoặc ảnh chụp đầy đủ. Feed chỉ có upsert không đủ để kết luận |
| Mất kết nối sau ghi trước xác nhận | Đọc lại không tăng tổng, O2 không sống lại | Mốc đọc, mốc commit và version xóa còn giữ |

So hai connector trên cùng cửa sổ và cùng quyền trong vùng đích độc lập. So cả tập ID thiếu/thừa, trạng thái xóa, tổng theo ngày, độ trễ, chi phí nạp lại và khả năng thực hiện yêu cầu xóa dữ liệu. Chỉ đổi luồng đọc của consumer sau khi đạt tiêu chí. Tách state của hai connector trong thời gian so sánh.

Đọc tiếp [state của Python](../../01_Python/manual/03_state_and_recovery.md), [quy tắc giữ raw](../../../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) và [CDC từ snapshot tới log](../../../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md). Các lựa chọn bắt nguồn từ [nhóm ingestion của roadmap theo vai trò](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/ingestion).
