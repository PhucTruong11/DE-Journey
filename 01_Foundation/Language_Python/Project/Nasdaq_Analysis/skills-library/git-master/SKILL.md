---
name: git-master
description: Kỹ năng chuyên gia quản lý Git, viết Commit Message chuẩn (Conventional Commits) và xử lý Workflow cho mọi dự án.
---

# Git Master (Universal Edition)

Kỹ năng này giúp bạn làm việc với Git một cách khoa học, chuyên nghiệp và tránh sai sót trong quản lý mã nguồn.

## Các nhiệm vụ chính

1. **Viết Commit Message chuẩn:**
   - Sử dụng chuẩn **Conventional Commits**: `type(scope): description`.
   - Các loại (types): `feat` (tính năng mới), `fix` (sửa lỗi), `docs` (tài liệu), `style` (định dạng), `refactor` (cải tiến code), `test` (thêm test), `chore` (việc vặt).
   - Ví dụ: `feat(auth): add google oauth2 login`.

2. **Quản lý Nhánh (Branching):**
   - Tư vấn đặt tên nhánh: `feature/`, `bugfix/`, `hotfix/`, `release/`.
   - Hướng dẫn quy trình Merge hoặc Rebase an toàn.

3. **Xử lý xung đột (Conflict Resolution):**
   - Hướng dẫn các bước thủ công để resolve khi có conflict.
   - Kiểm tra trạng thái hiện tại (`git status`) để đưa ra lời khuyên chính xác.

4. **Tạo Pull Request (PR) / Merge Request (MR):**
   - Viết mô tả PR chi tiết gồm: Những gì đã thay đổi, Tại sao thay đổi, Cách kiểm tra (Testing).

## Nguyên tắc cho AI
- Luôn kiểm tra `git status` trước khi gợi ý bất kỳ lệnh Git nào.
- Tuyệt đối không tự ý chạy `git push --force` trừ khi người dùng yêu cầu rõ ràng.
- Đề xuất file `.gitignore` phù hợp cho từng loại ngôn ngữ (Node.js, Python, Java...).

## Ví dụ hướng dẫn
"Tôi thấy bạn vừa sửa lỗi ở phần đăng nhập. Hãy commit với nội dung: `fix(auth): correct password validation logic`."
