# Điện Toán Đám Mây (Cloud Computing)

> "There is no cloud, it's just someone else's computer" (Không có đám mây nào cả, đó chỉ là máy tính của người khác).

## 1. 3 Mô hình Dịch vụ Đám Mây

Bạn cần phân biệt rõ để mua đúng dịch vụ cho Data Pipeline của mình:

1. **IaaS (Infrastructure as a Service - Hạ tầng):**
   - Bạn thuê một cái máy tính trắng (Server ảo) từ AWS (EC2) hoặc Google Cloud (GCE). Bạn tự cài hệ điều hành, cài Database, tự lo bảo mật. Tự do nhất nhưng tốn sức nhất.
2. **PaaS (Platform as a Service - Nền tảng):**
   - Cloud cung cấp sẵn môi trường. Bạn chỉ việc vứt Code lên là chạy. Không cần lo Server bị hỏng hay hệ điều hành lỗi. (Ví dụ: Heroku, Google App Engine).
3. **SaaS (Software as a Service - Phần mềm):**
   - Sản phẩm hoàn thiện, bạn chỉ việc dùng. (Ví dụ: Google Drive, Snowflake Data Warehouse, Fivetran).

## 2. Serverless Computing (Điện toán không máy chủ)

Đây là xu hướng tối thượng cho Data Engineering hiện tại (Ví dụ: AWS Lambda, Google Cloud Functions).
- Bạn viết 1 đoạn script Python hút dữ liệu.
- Thay vì thuê 1 server mở chạy 24/7 (tốn tiền), bạn đẩy code lên Serverless.
- Cloud chỉ tính tiền đúng số giây mà code của bạn chạy (ví dụ 5 giây). Xong việc nó tự tắt. Cực kỳ tiết kiệm.

## 3. Tại sao Cloud lại quan trọng với POE?

Một Product Operation Engineer giỏi phải biết **FinOps** (Tối ưu chi phí Cloud). 
- Dữ liệu ít dùng (như file log năm ngoái) thì đẩy xuống loại ổ cứng giá rẻ (Cold Storage).
- Tính toán nặng (Train AI) thì thuê Spot Instance (Server giảm giá) để chạy cho rẻ.
- Không để quên server chạy cuối tuần đốt hàng ngàn đô la của công ty.
