# 🏆 Gemini CLI - Siêu Hướng Dẫn (Bản Đặc Biệt)

Tài liệu này tổng hợp mọi lệnh từ cơ bản đến nâng cao để bạn làm chủ Gemini CLI.

---

## 1. Lệnh Hệ Thống "Quyền Năng" (Slash Commands)
| Lệnh | Chi tiết công dụng & Mẹo |
| :--- | :--- |
| **`/stats model`** | Xem hạn mức câu hỏi ngày, số lượng token đang dùng. |
| **`/resume`** | Xem và quay lại các phiên chat cũ (không bao giờ mất hội thoại). |
| **`/rewind`** | "Undo" hành động sai lầm của AI (Quay lại bước trước). |
| **`/restore`** | Khôi phục file gốc nếu AI lỡ tay sửa hỏng code của bạn. |
| **`/init`** | Tạo file `GEMINI.md` để dạy AI cách làm việc riêng cho project này. |
| **`/clear`** | `clear` (xóa màn hình), `clear cache` (quét lại toàn bộ file mới). |
| **`/theme`** | Đổi màu giao diện (Gõ `/theme` rồi chọn màu bạn thích). |
| **`/editor`** | Soạn thảo prompt trong VS Code/Vim (Phím tắt: `Ctrl + G`). |

---

## 2. Quản lý Skills & Bộ nhớ (Advanced)
*   **Dạy AI kỹ năng mới:** `gemini skills install <tên>.skill --scope user`.
*   **Nhớ lâu dài:** "Lưu vào bộ nhớ dự án rằng..." hoặc "Lưu vào bộ nhớ toàn cầu rằng...".
*   **Xóa kỹ năng:** `gemini skills uninstall <tên-skill>`.

---

## 3. Chế độ Lập kế hoạch (`/plan`) - RẤT QUAN TRỌNG
Khi bạn giao một task cực kỳ khó (ví dụ: "Xây dựng hệ thống dự báo chứng khoán"), hãy gõ:
`***/plan [Yêu cầu của bạn]***`
*   **Bước 1:** AI sẽ chỉ đọc file để nghiên cứu (không sửa code).
*   **Bước 2:** AI viết ra một file kế hoạch `.md`.
*   **Bước 3:** Bạn duyệt kế hoạch, sau đó AI mới bắt đầu thực hiện.
*   **Lợi ích:** Tránh sai sót, code sạch và đúng ý đồ kiến trúc của bạn.

---

## 4. Phím tắt giúp bạn nhanh như chớp
*   `Tab`: Auto-complete (tên file, đường dẫn).
*   `Ctrl + C`: Dừng AI ngay lập tức nếu nó đang nói nhảm hoặc chạy sai lệnh.
*   `Ctrl + Enter`: Xuống dòng mà không gửi câu hỏi.
*   `Shift + Tab`: Chuyển giữa chế độ "Hỏi trước khi chạy" và "Tự động hoàn toàn".

---
*Mẹo: Nếu AI bị "ngáo", hãy dùng `/clear` để reset lại tư duy của nó!*
