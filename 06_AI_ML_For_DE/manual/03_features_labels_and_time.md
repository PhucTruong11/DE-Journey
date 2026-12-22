# 03 · Xây tập huấn luyện đúng với thời điểm ra quyết định

**Ví dụ giả lập.** Khi một dòng hàng được giao tại T, dự báo có yêu cầu hoàn hợp lệ trong 30 ngày tiếp theo hay không. Đội hỗ trợ chỉ dùng điểm để xếp hàng cần kiểm. Tất cả thời điểm trong ví dụ là UTC. Mỗi dòng hàng được giao một lần. Nếu giao nhiều đợt, phải chọn lại grain và mốc T.

## Hợp đồng giữa DE và người huấn luyện

| Thành phần | Quy ước |
| --- | --- |
| Mẫu | Một dòng cho mỗi `shop × line_id × T` đủ điều kiện, giữ cả mẫu chưa có lịch sử |
| Feature | Số lần hoàn của SKU đã biết trong `[T−24h, T)`, giá, kênh và lượng bán có tại T |
| Nhãn | Có yêu cầu hợp lệ trong `[T, T+30 ngày)`. Loại yêu cầu trùng theo ID và trạng thái đã chốt |
| Đủ tuổi | Chỉ dùng nhãn khi đã hết cửa sổ, đủ dữ liệu và qua hạn xử lý trễ theo hợp đồng |
| Ngoại lệ | Tách thiếu dữ liệu khỏi giá trị 0. Tách nhãn đang chờ khỏi lớp âm |
| Phiên bản | Ghim tập nguồn, quy tắc chọn mẫu, đặc trưng, nhãn, thời gian chốt và lần tính |

**Leakage** xảy ra khi dữ liệu dùng để học hoặc đánh giá tiết lộ điều hệ thống chưa thể biết lúc cần dự đoán. **Parity** là sự nhất quán giữa cách tạo đầu vào khi train và khi phục vụ. Cùng tên cột chưa bảo đảm cùng cách tính hoặc cùng mốc cắt.

Một sự kiện có `event_at` là thời điểm xảy ra, `ingested_at` là lúc pipeline nhận và `available_at` là lúc dữ liệu đã qua kiểm, có thể được hệ thống dự đoán truy xuất. Khi phục vụ bằng snapshot, mốc cuối thường là lúc snapshot được công bố. Chọn đồng hồ theo đúng đường phục vụ.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  S["Danh sách dòng hàng và T"] --> X["Một vector feature tại T"]
  H["Lịch sử feature có mốc khả dụng"] --> X
  S --> Y["Quan sát nhãn trong 30 ngày"]
  Y --> Q{"Đã đủ tuổi và đủ nguồn?"}
  Q -->|Chưa| P["Chờ, giữ trạng thái pending"]
  Q -->|Đủ| J["Ghép X và y theo khóa mẫu"]
  X --> J
  J --> D["Chia theo thời gian và cố định snapshot"]
  X --> V["Đối chiếu feature phục vụ tại cùng T"]
```

## SQL · một sửa đổi đến trễ

Nguồn dưới đây lưu **giá trị đặc trưng đã tính** trên mỗi mốc `feature_at`, có nhiều bản sửa. Đây là ví dụ lấy snapshot gần nhất với độ cũ dưới một giờ. Đặc trưng của snapshot được tính đến mốc đó. Muốn cửa sổ kết thúc chính xác tại T phải tính phần chênh của cửa sổ hoặc dựng snapshot đúng T. Quy ước snapshot có thể dùng ngay khi `available_at = T` do đã commit trước lượt đọc. Nếu không biết thứ tự cùng mốc, dùng biên nghiêm ngặt hơn hoặc lưu sequence.

```sql
WITH samples(shop, line_id, sku, t) AS (
  VALUES ('A','L1','X', TIMESTAMP '2026-01-10 10:00:00'),
         ('A','L2','X', TIMESTAMP '2026-01-10 10:30:00'),
         ('B','L3','X', TIMESTAMP '2026-01-10 10:00:00')
), history(shop, sku, feature_at, available_at, rev, n) AS (
  VALUES
    ('A','X',TIMESTAMP '2026-01-10 09:55:00',TIMESTAMP '2026-01-10 09:56:00',1,4),
    ('A','X',TIMESTAMP '2026-01-10 09:55:00',TIMESTAMP '2026-01-10 10:20:00',2,7),
    ('A','X',TIMESTAMP '2026-01-10 10:05:00',TIMESTAMP '2026-01-10 10:35:00',1,9),
    ('B','X',TIMESTAMP '2026-01-10 08:00:00',TIMESTAMP '2026-01-10 08:01:00',1,3)
), ranked AS (
  SELECT s.shop, s.line_id, s.t, h.n,
         ROW_NUMBER() OVER (
           PARTITION BY s.shop, s.line_id, s.t
           ORDER BY h.feature_at DESC, h.rev DESC
         ) AS rn
  FROM samples AS s
  LEFT JOIN history AS h ON h.shop = s.shop AND h.sku = s.sku
    AND h.feature_at > s.t - INTERVAL '1 hour'
    AND h.feature_at <= s.t AND h.available_at <= s.t
)
SELECT shop, line_id, n FROM ranked WHERE rn = 1 ORDER BY shop, line_id
```

| Mẫu | Kết quả | Vì sao |
| --- | ---: | --- |
| A, L1 | 4 | Lúc 10:00 chưa có bản sửa |
| A, L2 | 7 | Bản sửa đã tới, snapshot 10:05 chưa được công bố |
| B, L3 | NULL | Chỉ có giá trị quá cũ, không mượn dữ liệu shop A |

SQL tự chứa cho DuckDB. Điều kiện dưới là `>` nên giá trị đúng 60 phút tuổi bị loại. Quy ước revision tăng trong từng khóa và mốc. Chặn xung đột cùng revision trước khi xếp hạng. Lưu cả lý do thiếu ở hệ thống thật. Nếu chỉ còn bảng latest đã ghi đè, truy vấn không thể phục hồi lịch sử đã mất.

## Chia tập và backtest

Ví dụ quyết định train lúc 00:00 ngày 01/03/2026. Giả định nguồn xác nhận đủ nhãn sau 30 ngày quan sát cộng 2 ngày trễ. Mẫu 00:00 ngày 28/01 vừa đủ 32 ngày, mẫu ngày 29/01 chưa đủ. Nhãn cho mẫu sớm hơn vẫn phải qua kiểm độ phủ.

1. Mô phỏng lần train ở mốc quá khứ. Chỉ nhận mẫu đủ nhãn tại mốc ấy, kể cả những ca dương tính đã biết sớm cũng phải tuân theo cách chọn cohort thống nhất.
2. Đánh giá trên các lần dự đoán sau mốc train. Chờ nhãn của cả kỳ validation đủ tuổi trước khi chọn cấu hình. Đặt kỳ test sau lúc quyết định cấu hình và kiểm lại trên các mốc lăn tiếp theo.
3. Chỉ học điền thiếu, chuẩn hóa, mã hóa danh mục từ train. Với tỷ lệ hoàn theo SKU, chỉ lấy lịch sử nhãn đã biết ở thời điểm của **từng mẫu**. Tổng hợp một lần trên cả train có thể làm một dòng nhìn thấy nhãn của chính nó.
4. Nếu mục tiêu là khách mới, tách cả khách giữa các tập. Nếu mục tiêu là phục vụ khách cũ quay lại, cho phép cùng khách nhưng chỉ dùng lịch sử đã biết. Đo hai nhóm riêng.

## Phát lại và kiểm tính nhất quán

Khi đơn sửa SKU từ X sang Y, tìm cả hai thực thể, tính lại các cửa sổ bị ảnh hưởng. Duy trì bản lịch sử từng biết để kiểm thử quá khứ. Phát hành phiên bản nhãn mới nếu đính chính thay kết quả, lưu lý do và chênh số mẫu. Chạy lại cùng bộ phiên bản phải cho cùng tập khóa, số liệu và dấu vết, không ghi thêm mẫu trùng.

Đối chiếu một số dự đoán đã lưu với phép dựng offline cùng T, cùng phiên bản. So từng giá trị, cờ thiếu và tuổi. Kiểm cả số mẫu vào, số đủ nhãn, số chờ, tỷ lệ dương theo kênh. Nếu quyền lưu trữ không cho phép giữ vector, dùng dữ liệu kiểm đã khử định danh hoặc dấu kiểm được duyệt.

Đọc [Feast và giới hạn point-in-time join](../../04_Data_Processing/07_Feast/manual/README.md), [hai trục thời gian](../../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md), [tài liệu Feast](https://docs.feast.dev/getting-started/concepts/point-in-time-joins) và [các bẫy gây leakage](https://scikit-learn.org/stable/common_pitfalls.html).

[Tiếp theo · Deep learning](04_deep_learning_and_embeddings.md) · [Đi thẳng tới vận hành ML](05_serving_and_mlops.md) · [Mục lục](../README.md)
