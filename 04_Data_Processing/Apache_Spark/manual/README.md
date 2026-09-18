# Apache Spark ✨

> **Apache Spark** là một framework điện toán phân tán khổng lồ (Distributed Computing), được thiết kế để xử lý dữ liệu ở quy mô Big Data (hàng Terabytes đến Petabytes) một cách nhanh chóng.

## Vấn đề Spark giải quyết là gì?
Hãy tưởng tượng bạn dùng thư viện `pandas` (Python) để xử lý một file CSV nặng 1GB. Laptop của bạn có 16GB RAM, mọi thứ chạy rất mượt.

Nhưng ngày hôm sau, sếp quăng cho bạn một đống file CSV nặng **500GB**. Pandas và chiếc laptop 16GB RAM của bạn sẽ đứng hình ngay lập tức (Out of Memory).

Để xử lý 500GB này, bạn cần một cụm máy chủ (Cluster) gồm 10 máy tính, mỗi máy có 64GB RAM. **Apache Spark chính là phần mềm giúp bạn ra lệnh cho 10 máy tính này cùng chia nhau đọc và xử lý 500GB dữ liệu cùng một lúc.**

## Các khái niệm cốt lõi

1. **Driver & Executor (Kiến trúc Master-Worker):**
   - **Driver:** Là người giám đốc (Máy chính). Nó nhận code Python/SQL của bạn, lập kế hoạch, và chia nhỏ việc ra.
   - **Executor:** Là các nhân viên (Các máy con). Chúng nhận việc từ Driver, đọc dữ liệu, tính toán, và gửi kết quả về.

2. **Khối dữ liệu phân tán (RDD, DataFrame):**
   - Dữ liệu 500GB không nằm trong 1 biến trên 1 máy, mà được băm nhỏ thành các "vách ngăn" (Partitions). Mỗi máy Executor sẽ giữ vài Partitions trong RAM của nó.
   - Spark DataFrame có cú pháp khá giống `pandas`, nhưng bên dưới nó đang chạy song song trên nhiều máy!

3. **Lazy Evaluation (Tính toán lười biếng):**
   - Khi bạn bảo Spark: "Đọc file này, lọc ra user tuổi > 25, sau đó viết hoa tên lên". Spark **không làm gì cả**, nó chỉ ghi chép lệnh vào một bản kế hoạch (DAG).
   - Chỉ khi nào bạn dùng lệnh hành động (Action - ví dụ: `.show()`, `.count()`, `.write()`), Spark mới tối ưu bản kế hoạch đó và kích hoạt dàn máy chạy một lèo cực kỳ tối ưu.

## Hệ Sinh Thái Spark
- **Spark SQL:** Cho phép bạn viết câu lệnh SQL thuần túy để truy vấn Big Data.
- **Spark Streaming:** Xử lý dữ liệu thời gian thực (real-time).
- **MLlib:** Thư viện Machine Learning phân tán (để train mô hình trên cụm máy tính khổng lồ).

*Trong khóa học này, chúng ta sẽ tập trung chủ yếu vào **PySpark** (Dùng ngôn ngữ Python để gọi API của Spark).*
