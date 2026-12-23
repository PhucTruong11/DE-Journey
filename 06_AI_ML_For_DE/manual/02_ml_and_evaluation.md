# 02 · Học máy để hỗ trợ một quyết định

Để tự tính chi phí báo nhầm, đọc [xác suất và Bayes](math/02_probability_bayes.md), rồi chạy [thí nghiệm dự báo lô trễ](../cases/03_pipeline_delay.md).

Một bộ quy tắc có thể đủ khi cần phát hiện đơn thiếu khóa. ML hữu ích khi kết quả còn chưa biết, có dữ liệu học và có thể đo lợi ích so với phương án đơn giản. Trước khi train, ghi rõ người hành động, thời điểm, năng lực xử lý và chi phí quyết định sai.

## Học gì từ dữ liệu?

| Dạng bài toán | Đầu ra | Baseline để so | Thước đo gợi ý |
| --- | --- | --- | --- |
| Hồi quy | Số phút giao hàng | Trung vị theo tuyến và giờ | MAE, RMSE, tỷ lệ vượt hạn |
| Phân loại | Booking có hủy trước giờ nhận phòng? | Tỷ lệ hủy lịch sử theo khách sạn | Precision, recall ở ngưỡng đã chọn, calibration |
| Xếp hạng | Dòng hàng nào cần kiểm trước? | Tỷ lệ hoàn theo SKU | Precision@K, recall@K, average precision |
| Dự báo chuỗi thời gian | Lượng đặt theo ngày cho tuần tới | Cùng thứ tuần trước | Sai số ở từng khoảng dự báo, backtest nhiều mốc |
| Không giám sát | Phân nhóm hành vi hoặc điểm bất thường | Quy tắc theo phân vị và mùa vụ | Độ ổn định, số cảnh báo hữu ích được xác minh |

Học có giám sát cần cặp đầu vào X và kết quả y. Học không giám sát tìm cấu trúc trong X, nên một điểm xa cụm chỉ là tín hiệu điều tra. Học tự giám sát có thể tạo mục tiêu từ chính dữ liệu, ví dụ dự đoán token tiếp theo trong chuỗi.

**Train** điều chỉnh tham số để giảm hàm mất mát. Với gradient descent, gradient chỉ hướng tăng cục bộ của loss, tốc độ học điều chỉnh độ lớn bước đi theo hướng ngược lại. **Validation** chọn cấu hình, ngưỡng hoặc mô hình. **Test** đánh giá phương án đã chốt trên dữ liệu độc lập. Nếu cứ đổi cấu hình sau mỗi lần xem test thì cần một kỳ kiểm tra mới.

### Mô hình học từ một dòng thế nào?

Dùng hồi quy một biến với `ŷ = w × x`. Giả sử x là quãng đường 2 km, thời gian thật y là 10 phút và w ban đầu là 3 phút/km. Chọn hàm mất mát bình phương `L = (ŷ − y)²`.

1. Dự đoán 6 phút, sai số −4 phút, loss bằng 16.
2. Độ dốc theo trọng số là `2 × (ŷ − y) × x = −16`. Với tốc độ học 0,1, lấy `w mới = 3 − 0,1 × (−16) = 4,6`.
3. Dự đoán lại được 9,2 phút, loss còn 0,64. Đây chỉ là kết quả trên chính dòng đã dùng để học. Muốn biết mô hình có ích trên chuyến mới, phải đánh giá ngoài tập train.

Nếu cùng chuyến bị nhân ba khi JOIN với bảng thanh toán, nó đóng góp ba lần vào tổng loss của tập. Đây là lý do DE phải kiểm grain **trước** khi train. Đọc thêm [gradient descent](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent).

### Chọn họ mô hình đầu tiên

- Hồi quy tuyến tính cộng đóng góp có trọng số để dự báo số. Logistic regression biến tổng có trọng số qua sigmoid để phân loại nhị phân. Cả hai giúp đặt mốc so sánh và phát hiện lỗi thang đo.
- Cây quyết định tách dữ liệu theo điều kiện. Random forest gộp nhiều cây để giảm biến động. Gradient boosting bổ sung cây tuần tự để giảm phần lỗi còn lại. Với dữ liệu bảng, so các phương án này trước khi tăng độ phức tạp.
- Khi train tốt lên nhưng validation xấu đi, kiểm học thuộc, lặp thực thể và khác biệt theo thời gian. Khi cả hai đều kém, kiểm nhãn, dữ liệu thiếu và tín hiệu trước khi thêm mô hình.

## Hồi quy · một lỗi lớn ảnh hưởng ra sao?

Dự báo ba đơn đều 30 phút. Thực tế là 29, 31 và 40. Sai số tuyệt đối là 1, 1, 10 phút. **MAE = 4 phút** và **RMSE = √34 ≈ 5,83 phút**. Bình phương làm lỗi lớn có trọng lượng cao hơn. Nếu nghiệp vụ tính phạt khi giao sau 35 phút thì kiểm thêm số đơn bị bỏ sót ở ngưỡng này. [Google ML Crash Course về loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss).

## Phân loại · đội vận hành chỉ xem được 20 trường hợp

Giả sử trong 1.000 giao dịch đã đủ nhãn, 10 giao dịch có vấn đề. Chọn 20 dòng điểm cao nhất. Có 8 dòng đúng, 12 báo nhầm, còn sót 2 trường hợp. Giả sử mọi dòng đều được xác minh độc lập.

| | Nhãn có vấn đề | Nhãn bình thường |
| --- | ---: | ---: |
| Đưa đi xem xét | TP = 8 | FP = 12 |
| Không đưa đi | FN = 2 | TN = 978 |

- **Precision@20 = 8/20 = 40%** phản ánh hiệu quả hàng chờ. **Recall@20 = 8/10 = 80%** phản ánh độ bao phủ.
- Accuracy là 986/1.000 = 98,6%. Phương án bỏ qua mọi dòng có accuracy 99% nhưng bỏ sót cả 10.
- Giả sử kiểm một dòng tốn 1 đơn vị, mỗi trường hợp bỏ sót tốn 30 và kiểm tra luôn xử lý đúng. Chi phí là `20 + 2 × 30 = 80` so với 300 nếu bỏ qua. Khi có chi phí làm phiền người dùng hoặc mức thiệt hại khác nhau, đưa chúng vào phép so sánh.
- Chỉ biết nhãn của 20 dòng được chọn sẽ làm thiếu mẫu đối chiếu. Khi chưa biết FN, chưa thể công bố recall toàn hệ thống.

[Giải thích precision và recall](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall). Thử ngưỡng trên validation, ghi lại số dòng/ngày, cách xử lý hòa điểm, tỷ lệ nền và kết quả theo kênh. Khi lượng giao dịch đổi, một ngưỡng cố định có thể vượt năng lực 20 dòng.

## Xếp hạng khác hiệu chỉnh xác suất

Với ba dòng có nhãn theo thứ tự điểm giảm dần là `[1, 0, 1]`, average precision (AP) bằng `(1/1 + 2/3)/2 ≈ 0,833`. Hai bộ điểm `[0.99, 0.90, 0.80]` và `[0.70, 0.20, 0.10]` xếp thứ tự giống nhau nhưng cộng lại ra hai kỳ vọng rất khác. Khi đọc báo cáo ghi PR-AUC, kiểm cách tính vì AP và tích phân hình thang trên đường precision–recall có thể khác. [Định nghĩa AP](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.average_precision_score.html).

Nếu 100 booking có xác suất dự báo gần 0,2 và 38 booking hủy, nhóm này có chênh lệch khoảng 18 điểm phần trăm. Kiểm độ đủ nhãn, cỡ mẫu, kỳ và khách sạn trước khi hiệu chỉnh. Vẽ tỷ lệ thực theo nhóm xác suất và lưu số quan sát mỗi nhóm. Hiệu chỉnh trên dữ liệu độc lập với dữ liệu khớp mô hình, giữ test cuối riêng. [Hướng dẫn calibration](https://scikit-learn.org/stable/modules/calibration.html).

**Quyết định còn cần bằng chứng riêng.** Điểm rủi ro cao không cho biết liên hệ khách có làm họ thay đổi hành vi hay không. Xem [đánh giá tác động bằng A/B](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) và [case khách sạn](../cases/01_platform_comparison.md).

[Tiếp theo · xây tập dữ liệu đúng thời điểm](03_features_labels_and_time.md) · [Mục lục AI/ML](../README.md)
