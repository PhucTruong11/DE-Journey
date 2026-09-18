# AI Agentic Coding & Vai Trò "Người Điều Phối"

> AI đã bước qua thời kỳ "Chat hỏi đáp" (như ChatGPT thời kỳ đầu). Chúng ta đang ở kỷ nguyên **Agentic AI** - AI có khả năng tự động đọc file, phân tích dự án, lập kế hoạch, viết code, chạy test và sửa lỗi.

## 1. AI Agentic Coding là gì?

Thay vì bạn phải copy/paste từng đoạn code từ ChatGPT về máy rồi tự chạy, các công cụ AI Agentic (như Cline, Cursor, hay hệ thống Antigravity) được gắn trực tiếp vào môi trường lập trình của bạn (IDE).
- Nó có thể đọc toàn bộ codebase.
- Nó có thể tự gõ lệnh trong Terminal.
- Nó có thể tự tạo file mới, xóa file cũ, sửa code và tự debug.

Nó giống như một **Worker (Thực tập sinh siêu phàm)** làm việc trực tiếp trên máy của bạn.

## 2. Kỹ năng "Điều khiển Worker" (Prompt Engineering Cấp Cao)

Là một Product Operation Engineer, công việc của bạn không phải là gõ từng dòng lệnh SQL hay Python, mà là viết một "đơn đặt hàng" (Prompt) cực kỳ chuẩn xác cho AI Agent.

**Một Prompt chuẩn DE phải có:**
1. **Bối cảnh (Context):** "Dữ liệu đang lấy từ API A, có phân trang, định dạng JSON".
2. **Yêu cầu Kiến trúc (Architecture):** "Viết code bằng Python, chỉ dùng thư viện chuẩn, không dùng Pandas vì môi trường Serverless giới hạn RAM".
3. **Quản lý rủi ro (Error Handling):** "Thêm cơ chế tự động Retry 3 lần nếu API timeout, và ghi log lại lỗi".
4. **Đầu ra (Output):** "Lưu kết quả thành file Parquet có nén Snappy".

## 3. Workflow Làm Việc Cùng AI Agent

1. **Plan (Lập Kế Hoạch):** Yêu cầu AI đọc hệ thống hiện tại và đề xuất giải pháp. BẠN là người duyệt giải pháp (Approve).
2. **Execute (Thực thi):** Bấm nút cho AI tự động viết code, tạo file. (Tuyệt đối không để AI chạy lung tung mà không có sự đồng ý của bạn).
3. **Verify (Kiểm chứng):** Yêu cầu AI tự viết Unit Test và chạy test để chứng minh code đúng. BẠN là người kiểm tra kết quả cuối cùng.
4. **Deploy (Triển khai):** BẠN duyệt đẩy code lên hệ thống CI/CD để đưa ra Production.

Tóm lại, bạn là Manager, AI là Coder. Kỹ năng Manager quan trọng hơn kỹ năng gõ code!
