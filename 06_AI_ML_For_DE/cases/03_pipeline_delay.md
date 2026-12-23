# Case 03 · Lô nào có nguy cơ trễ hạn 07:00?

**Người dùng là kỹ sư trực.** Lúc 06:30 giờ Việt Nam, người trực muốn ưu tiên kiểm tra các lô có nguy cơ không công bố kịp 07:00. Mô hình chỉ sắp thứ tự kiểm tra. Quyền công bố vẫn do các điều kiện chất lượng và đối soát quyết định.

Toàn bộ số liệu dưới đây là giả lập. Phần SQL minh họa cách dựng một ảnh dữ liệu. Phần Python là thí nghiệm độc lập để học cách huấn luyện và đánh giá. Mỗi khối có thể chạy riêng.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Lịch các lô phải giao"] --> D["Một hàng mỗi lô lúc 06:30"]
  B["Biên nhận và độ trễ đã biết"] --> D
  D --> E["Quy tắc nền và điểm mô hình"]
  E --> F["Danh sách ưu tiên cho người trực"]
  G["Phiên BI thực sự đọc được"] --> H["Chốt nhãn sau hạn"]
  H --> I["So dự đoán với kết quả cùng khóa"]
  E --> I
  I --> J["Đo lỗi, chi phí và độ phủ"]
  J -.-> K["Huấn luyện lại trên kỳ đủ nhãn"]
  K -.-> E
```

## 1. Chốt hợp đồng trước khi train

| Thành phần | Quy ước trong case |
| --- | --- |
| Grain | Một lần chấm cho mỗi `(pipeline_id, business_date, score_at)` trong lịch, kể cả lô chưa chạy |
| Feature | Số phút trễ của nguồn đã được ghi nhận tại 06:30. Chỉ lấy bản có giờ đo và giờ sẵn sàng đều không sau mốc chấm |
| Nhãn | 1 nếu bản hợp lệ đầu tiên đến tay BI sau 07:00 hoặc không xuất hiện khi đã xác minh đủ log. Đúng 07:00 tính là đúng hạn |
| Thiếu dữ liệu | Không có feature thì chuyển sang kiểm nguồn. Mất log công bố thì nhãn chưa biết, chưa dùng để train |
| Lưu vết | Lưu phiên dữ liệu, thời điểm chấm, phiên mô hình, điểm, ngưỡng và lý do dự phòng. Khi chấm lại, giữ riêng phiên cũ |
| Giới hạn | Học khả năng trễ theo quy trình hiện tại. Muốn biết cảnh báo có giúp giảm trễ cần đánh giá tác động của can thiệp |

### Dựng ảnh tại phút thứ 30 sau 06:00

Truy vấn DuckDB dùng một ngày giả định. Mỗi quan sát có khóa pipeline, thời điểm đo, thời điểm xuất hiện và phiên. Bản sửa của A đo lúc 06:25 nhưng đến 06:32. B chưa có số đo. C được đo đúng biên.

```sql
WITH schedule(id, cutoff) AS (VALUES ('A',30),('B',30),('C',30)),
observations(id, measured, available, ver, lag_min) AS (
  VALUES ('A',25,26,1,8), ('A',25,32,2,2),
         ('A',20,28,1,15), ('C',30,30,1,0)
), ranked AS (
  SELECT s.id, s.cutoff, o.lag_min,
         ROW_NUMBER() OVER (
           PARTITION BY s.id, s.cutoff
           ORDER BY o.measured DESC, o.ver DESC, o.available DESC
         ) AS rn
  FROM schedule s LEFT JOIN observations o
    ON s.id = o.id AND o.measured <= s.cutoff AND o.available <= s.cutoff
)
SELECT id, lag_min, lag_min IS NULL AS needs_check
FROM ranked WHERE rn = 1 ORDER BY id
```

Kết quả A = 8, B = NULL cần kiểm, C = 0. Lọc sau LEFT JOIN bằng WHERE có thể làm mất B. Xếp chỉ theo giờ đến có thể lấy nhầm số đo cũ 15. Với nhiều kỳ, thêm khóa kỳ vào phép nối và cửa sổ. Chặn hai bản cùng khóa, giờ đo, phiên mà khác giá trị. Thêm ngưỡng tuổi tối đa để một phép đo từ hôm qua không giả làm tín hiệu hiện hành.

## 2. Thử từ quy tắc đơn giản tới mô hình học được

Giả sử các kỳ dưới đây đều đủ nhãn và không có dữ liệu thiếu. Mỗi cặp là `(phút trễ nguồn, nhãn trễ báo cáo)`. Mỗi ngày có một lô, các ngày đã sắp thời gian. Đơn giản hóa bằng cách chia phút cho 10 cố định. Mốc chia không học từ test.

- **Train** dùng học trọng số logistic. Quy tắc nền báo khi nguồn trễ ít nhất 10 phút.
- **Validation** dùng chọn ngưỡng trong danh sách đã định. Bỏ sót tốn 4 điểm, báo nhầm tốn 1. Nếu hòa ưu tiên ít cảnh báo hơn, sau đó chọn ngưỡng cao hơn.
- **Test** dùng một lần cho quyết định sau khi đã cố định cách chọn. Mẫu quá nhỏ để suy rộng sang vận hành.

```python
from math import exp

train = [(0, 0), (2, 0), (8, 1), (3, 0), (6, 0), (12, 1),
         (4, 0), (9, 1), (5, 1), (10, 0), (1, 0), (14, 1)]
valid = [(3, 0), (7, 1), (11, 1), (6, 0), (1, 0), (14, 1)]
test = [(4, 0), (7, 0), (8, 1), (12, 1), (2, 1), (13, 0)]


def probability(minutes: int, w: float, b: float) -> float:
    """Sigmoid cho miền đầu vào nhỏ của ví dụ."""
    return 1 / (1 + exp(-(w * minutes / 10 + b)))


def fit(rows: list[tuple[int, int]]) -> tuple[float, float]:
    """Học logistic bằng gradient trung bình trên tập train."""
    w = b = 0.0
    for _ in range(500):
        dw = db = 0.0
        for x, y in rows:
            error = probability(x, w, b) - y
            dw += error * x / 10
            db += error
        w -= 0.25 * dw / len(rows)
        b -= 0.25 * db / len(rows)
    return w, b


def evaluate(rows: list[tuple[int, int]], scores: list[float],
             threshold: float) -> tuple[int, int, int, int]:
    """Trả chi phí, số cảnh báo, báo nhầm và bỏ sót."""
    flags = [score >= threshold for score in scores]
    pairs = list(zip(rows, flags, strict=True))
    fp = sum(flag and y == 0 for (_, y), flag in pairs)
    fn = sum(not flag and y == 1 for (_, y), flag in pairs)
    return 4 * fn + fp, sum(flags), fp, fn


w, b = fit(train)
val_scores = [probability(x, w, b) for x, _ in valid]
threshold = min(
    (0.2, 0.3, 0.4, 0.5, 0.6),
    key=lambda t: (*evaluate(valid, val_scores, t)[:2], -t),
)
baseline = evaluate(test, [float(x) for x, _ in test], 10)
model = evaluate(test, [probability(x, w, b) for x, _ in test], threshold)
print(round(w, 3), round(b, 3), threshold, baseline, model)
assert baseline == (9, 2, 1, 2)
assert threshold == 0.4 and model == (6, 4, 2, 1)
minutes = min(
    range(16),
    key=lambda t: (*evaluate(valid, [float(x) for x, _ in valid], t)[:2], -t),
)
assert minutes == 7
assert evaluate(test, [float(x) for x, _ in test], minutes) == model
```

Kết quả làm tròn là w = 3,906 và b = −2,833. Ngưỡng điểm 0,4 có chi phí thấp nhất trên validation. Khi tối ưu cả quy tắc theo phút trên validation, ngưỡng tốt nhất là 7 phút.

| Phương án trên 6 lô test | Cảnh báo | Báo nhầm | Bỏ sót | Điểm phạt |
| --- | ---: | ---: | ---: | ---: |
| Ngưỡng cố định 10 phút | 2 | 1 | 2 | 9 |
| Logistic ở ngưỡng 0,4 | 4 | 2 | 1 | 6 |
| Ngưỡng đã chọn 7 phút | 4 | 2 | 1 | 6 |

Kết luận trên mẫu này là chọn quy tắc 7 phút để thử song song, chưa có lý do triển khai model. Cả ba bỏ sót lô trễ khi nguồn chỉ chậm 2 phút. Nên điều tra tín hiệu khác cho lô này. Nếu đổi giả thuyết từ kết quả test, cần đánh giá trên tập mới.

**Phản biện quan trọng.** Với một đặc trưng và trọng số dương, sigmoid tăng theo độ trễ. Cắt theo điểm tương đương cắt theo phút. Ở 6 phút mô hình cho khoảng 0,380 và ở 7 phút cho khoảng 0,475. Vì đầu vào là số phút nguyên nên ngưỡng điểm 0,4 cho cùng quyết định với quy tắc 7 phút. Đây là lý do cần tối ưu cả quy tắc trên validation. Muốn học quan hệ phức tạp hơn, thử thêm tỷ lệ file đến, tốc độ ghi và tải chờ trước 06:30, rồi kiểm trên kỳ tương lai mới.

## 3. Đưa vào kiến trúc DE

1. Lấy lịch kỳ vọng độc lập với lịch sử Airflow. Nạp metadata theo giờ nhận có lookback phù hợp độ trễ đã đo. Khử trùng theo ID sự kiện và phiên. Lô không chạy vẫn phải có mặt trong mẫu số.
2. Chốt mỗi ảnh feature theo cutoff. Chỉ nâng watermark nạp sau khi ghi bền. Khi replay, cùng khóa chấm và phiên mô hình phải tái tạo được kết quả từ ảnh cũ. Ghi riêng phiên điều chỉnh.
3. Kiểm tổng số lô theo lịch bằng số đã chấm cộng số chuyển kiểm thủ công, hai tập khóa rời nhau. Kiểm độc lập phiên BI và tuổi nhãn. Không coi task cuối thành công là bằng chứng BI đã cập nhật.
4. Chạy thử song song quy tắc và model. So theo tuần, loại nguồn, số báo nhầm, số bỏ sót, tải tối đa đội trực và tỷ lệ thiếu feature. Nếu mất dữ liệu đầu vào hoặc không tái hiện được kết quả, quay về quy tắc và hiển thị lý do.
5. Khi người trực can thiệp và cứu một lô, ghi thời điểm can thiệp. Lô đó đúng hạn sau can thiệp có thể khiến một cảnh báo hữu ích bị tính là báo nhầm. Không suy ra giá trị nhân quả chỉ từ bảng phân loại.

**Gắn với dự án.** Với [LapLapTech](../../07_LapLapTech_Pipeline/09_Operations/README.md), có thể xem xét tín hiệu về phiên Gold và độ mới nguồn. Đây là hướng thử nghiệm cho dữ liệu mô phỏng. Cần xác nhận lịch, thời gian khả dụng của từng trường và bằng chứng người dùng đọc được trước khi chuyển sang dự án thật.

[Gradient](../manual/math/04_gradients.md) · [Feature và nhãn](../manual/03_features_labels_and_time.md) · [Lộ trình](../vinuni/README.md)
