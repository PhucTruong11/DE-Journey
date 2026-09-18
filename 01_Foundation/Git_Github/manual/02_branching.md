# 📖 Branching & Merging

## Branch là gì?

Branch = nhánh phát triển song song, cho phép làm feature mới mà không ảnh hưởng code chính.

```
main:       A --- B --- C ----------- G (merge)
                    \               /
feature:             D --- E --- F
```

## Các lệnh Branch

```bash
git branch                    # Liệt kê branch
git branch feature-login      # Tạo branch mới
git checkout feature-login    # Chuyển sang branch
git checkout -b feature-login # Tạo + chuyển (shortcut)
git switch feature-login      # Chuyển branch (cách mới)
git switch -c feature-login   # Tạo + chuyển (cách mới)

git branch -d feature-login   # Xóa branch đã merge
git branch -D feature-login   # Xóa branch chưa merge (force)
```

## Merge

```bash
git checkout main             # Chuyển về main
git merge feature-login       # Merge feature vào main
```

## Giải quyết Merge Conflict

Khi 2 branch sửa cùng 1 dòng → conflict:

```
<<<<<<< HEAD
code từ branch hiện tại (main)
=======
code từ branch đang merge (feature)
>>>>>>> feature-login
```

**Cách giải quyết:**
1. Mở file bị conflict
2. Chọn code muốn giữ (hoặc kết hợp)
3. Xóa các dòng `<<<<<<<`, `=======`, `>>>>>>>`
4. `git add .` → `git commit`

## Rebase (nâng cao)

```bash
git checkout feature
git rebase main               # Đặt lại base của feature lên main mới nhất
```

> ⚠️ **Không rebase branch đã push lên remote** — sẽ gây conflict cho người khác.

---

## 💡 Quy tắc đặt tên Branch

```
feature/login-page            # Tính năng mới
bugfix/fix-null-salary        # Sửa bug
hotfix/critical-crash         # Sửa lỗi khẩn cấp
chore/update-dependencies     # Việc bảo trì
```
