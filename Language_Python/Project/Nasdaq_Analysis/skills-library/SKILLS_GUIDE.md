# Hướng dẫn Quản lý Skills (Gemini CLI)

Tài liệu này tổng hợp các lệnh và quy trình để bạn làm việc với các kỹ năng (skills) của trợ lý AI.

## 1. Lệnh Quản lý Hệ thống
Các lệnh này gõ trực tiếp vào khung chat:

*   `/skills list`: Xem danh sách tất cả các skills đã cài đặt.
*   `/skills reload`: Cập nhật lại danh sách skills (dùng sau khi cài mới hoặc chỉnh sửa file skill).
*   `/skills help`: Xem hướng dẫn chi tiết của hệ thống về skills.

## 2. Lệnh Cài đặt và Gỡ bỏ
Gõ trong terminal (cmd/powershell):

*   **Cài đặt cho riêng project này:**
    `gemini skills install <tên-file>.skill --scope workspace`
*   **Cài đặt cho toàn bộ máy (dùng đâu cũng được):**
    `gemini skills install <tên-file>.skill --scope user`
*   **Gỡ bỏ một skill:**
    `gemini skills uninstall <tên-skill>`

## 3. Cách sử dụng Skill
Bạn không cần lệnh đặc biệt, chỉ cần yêu cầu bằng ngôn ngữ tự nhiên.

*   **Skill vừa tạo (`project-progress-checker`):**
    *   "Kiểm tra tiến độ hôm nay của tôi."
    *   "Báo cáo cuối ngày."
    *   "Tôi có đang làm đúng kế hoạch không?"

## 4. Quy trình Tạo Skill mới
1.  **Khởi tạo:** `node <đường-dẫn-skill-creator>/scripts/init_skill.cjs <tên-skill> --path .`
2.  **Chỉnh sửa:** Viết nội dung hướng dẫn vào file `SKILL.md` trong thư mục vừa tạo.
3.  **Đóng gói:** `node <đường-dẫn-skill-creator>/scripts/package_skill.cjs <tên-thư-mục-skill>`
4.  **Cài đặt:** Dùng lệnh cài đặt ở mục 2.

---
*Lưu ý: Nếu bạn quên đường dẫn đến công cụ tạo skill, cứ hỏi tôi, tôi sẽ tìm lại giúp bạn!*
