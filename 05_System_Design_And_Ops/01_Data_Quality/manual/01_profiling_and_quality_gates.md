# 01 · Từ khảo sát nguồn đến quyết định công bố

**Bài toán.** Sau khi thu thập line bán hàng, job báo đủ ba dòng và đúng tổng tiền. Liệu có thể tin con số của từng kênh? Phải chỉ ra bằng chứng nào sẽ phát hiện được một lỗi cụ thể.

## Core · lập hồ sơ một lô nhỏ

Cố định shop, ngày nghiệp vụ, danh sách file, mốc nguồn và đơn vị. Giả sử manifest đã duyệt có L1/web 100, L2/web 50, L3/app 80 nghìn VND. Tập nhận gồm L1/web 100, L9/web 50, L3/app 80. Đếm dòng, khóa duy nhất và tổng từng kênh đều khớp. L2 vẫn thiếu và L9 vẫn thừa.

```sql
WITH expected(id, channel, amount) AS (
  VALUES ('L1','web',100), ('L2','web',50), ('L3','app',80)
), received(id, channel, amount) AS (
  VALUES ('L1','web',100), ('L9','web',50), ('L3','app',80)
), compared AS (
  SELECT COALESCE(e.id, r.id) AS id,
         CASE WHEN e.id IS NULL THEN 'extra'
              WHEN r.id IS NULL THEN 'missing'
              WHEN e.channel IS DISTINCT FROM r.channel
                OR e.amount IS DISTINCT FROM r.amount THEN 'changed'
              ELSE 'ok' END AS result
  FROM expected AS e FULL OUTER JOIN received AS r ON e.id = r.id
)
SELECT id, result FROM compared WHERE result <> 'ok' ORDER BY id
```

Ví dụ dùng DuckDB. Kỳ vọng `L2 missing` và `L9 extra`. Trước phép nối, kiểm **riêng từng phía** về khóa NULL, trùng, phạm vi tenant và kiểu. Nếu nguồn chỉ có control total, ghi rõ phần chưa chứng minh được. Không lấy chính bảng vừa nạp làm chuẩn độc lập.

| Khía cạnh | Phép đo trên phạm vi đã chốt | Quyết định ví dụ |
| --- | --- | --- |
| Đầy đủ | Khớp 2/3 khóa kỳ vọng và đủ phân vùng | Thiếu L2, giữ bản cũ |
| Duy nhất | Số nhóm có nhiều hơn một dòng ở grain công bố | Mỗi key current tối đa một dòng. Raw có thể có nhiều lần giao |
| Hợp lệ | Miền giá, tiền tệ, enum, parse ngày theo version | Cách ly bản sai, đo giá trị tiền và nhóm bị ảnh hưởng |
| Chính xác | So với chứng từ hoặc hệ chuẩn độc lập | Amount hợp lệ vẫn có thể sai đơn vị, kiểm mẫu theo nguồn |
| Nhất quán | Refund gắn được line và cùng đơn vị | Chờ nếu line tới trễ trong hạn, quá hạn chuyển điều tra |
| Kịp thời | Tuổi sự kiện, mốc nhận đủ và giờ người dùng đọc được | Một dòng mới không chứng minh cả kỳ đã sẵn sàng |

Khung tham khảo [Government Data Quality Framework](https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework) và [nhóm data quality trong roadmap](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/governance/DATA-QUALITY.md).

## Advanced · cảnh báo biến động có bối cảnh

Ví dụ sáu thứ Hai trọn ngày của cùng shop có số đơn `98, 100, 102, 99, 101, 100`. Trung vị 100. Độ lệch tuyệt đối so với trung vị là `2, 0, 2, 1, 1, 0`, trung vị các độ lệch (MAD) bằng 1. Thứ Hai mới có 80 đơn, cách mốc 20 MAD. Đây là tín hiệu để mở điều tra. Sáu điểm chưa đủ để hiệu chỉnh xác suất báo động.

1. Loại ngày đóng cửa, ngày dở dang và kỳ lỗi đã xác nhận khỏi baseline bằng quy tắc lưu phiên bản. Không âm thầm xóa ngày thấp chỉ vì trông lạ.
2. Khi MAD bằng 0, dùng ngưỡng tuyệt đối có ý nghĩa với chủ nghiệp vụ hoặc thu thêm lịch sử. Khi mẫu số gần 0, báo số đếm cạnh tỷ lệ.
3. So tổng theo nguồn, kênh và phiên bản tracking. Lỗi tập khóa hoặc đơn vị có thể chặn phát hành. Nếu ledger đủ và tổng khớp, báo biến động cho business cùng bằng chứng. Không ép 80 về 100.
4. Lưu dữ liệu kiểm theo `release × dataset × scope × rule_version`, thêm `attempt_id` để truy vết retry. Ghi số dòng lỗi, tỷ lệ, giá trị ảnh hưởng, quyết định và người phụ trách. Đặt quyền riêng cho mẫu lỗi.

## Khi sửa dữ liệu

Giữ bản phục vụ tốt gần nhất, ghi độ cũ và tập bị ảnh hưởng. Nạp lại đúng lô sau khi xác nhận quyền nguồn, kiểm L2 trở lại và L9 biến mất, đối soát tổng 230 nghìn trước hoàn. Trong [case hoàn tiền](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md), kiểm thêm **một** R1 thành công 20 nghìn và thuần 210 nghìn. Bản sửa phải chịu cùng kiểm tra như bản lỗi và đọc lại được từ phía BI.

Xem [cách đặt kiểm tra bằng GX, dbt hoặc Python](README.md), [phân tích biến động](../../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) và [truy vết vận hành](../../03_Observability/manual/README.md).
