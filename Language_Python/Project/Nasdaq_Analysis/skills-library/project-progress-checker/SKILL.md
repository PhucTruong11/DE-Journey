---
name: project-progress-checker
description: Kiểm tra tiến độ hoàn thành task so với kế hoạch dự án (PLAN.md, TODO.md). Sử dụng khi người dùng muốn tổng kết cuối ngày hoặc kiểm tra xem mình có đang đi đúng lộ trình không.
---

# Project Progress Checker

Skill này giúp theo dõi tiến độ công việc dựa trên các file kế hoạch có sẵn trong dự án.

## Quy trình thực hiện

1. **Tìm kiếm Kế hoạch:**
   - Tìm các file: `PLAN.md`, `TODO.md`, `tasks.json`, hoặc `ROADMAP.md`.
   - Đọc nội dung để xác định các đầu việc (tasks) và thời hạn (deadlines).

2. **Xác định công việc đã làm trong ngày:**
   - Kiểm tra lịch sử Git (nếu có) trong vòng 24 giờ qua bằng lệnh `git log --since="24 hours ago"`.
   - Nếu không có Git, kiểm tra các file có thời gian chỉnh sửa (modified time) trong ngày hôm nay.

3. **Đối soát và Báo cáo:**
   - So sánh danh sách file/mã nguồn đã thay đổi với các task trong file kế hoạch.
   - Báo cáo theo định dạng:
     - ✅ **Đã hoàn thành:** [Danh sách task]
     - ⏳ **Đang thực hiện:** [Danh sách task]
     - 🚩 **Cảnh báo:** [Các task quá hạn hoặc chưa bắt đầu theo kế hoạch]
     - 💡 **Gợi ý:** [Hành động cho ngày mai]

## Lưu ý cho AI
- Luôn giữ thái độ khách quan nhưng khích lệ.
- Nếu không tìm thấy file kế hoạch, hãy đề nghị người dùng tạo một file `PLAN.md` mẫu.
