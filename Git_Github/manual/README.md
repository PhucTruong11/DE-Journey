# 📘 Git & GitHub — Manual Tổng Quan

> Folder này chứa toàn bộ tài liệu học Git & GitHub, kỹ năng **bắt buộc** cho mọi Developer và Data Engineer.

---

## 🎯 Mục Tiêu

- Hiểu Git workflow: init, add, commit, push, pull
- Thành thạo branching & merging
- Làm việc với Pull Request trên GitHub
- Giải quyết merge conflict
- Quản lý `.gitignore`, Git hooks

---

## 📂 Cấu Trúc Folder

```
Git_Github/
├── manual/                  ← 📘 Bạn đang ở đây
│   ├── README.md            ← Tổng quan & điều hướng
│   ├── 01_git_basics.md     ← init, clone, add, commit, status, log
│   ├── 02_branching.md      ← branch, checkout, merge, rebase
│   ├── 03_remote_github.md  ← remote, push, pull, fetch, Pull Request
│   └── 04_advanced.md       ← stash, cherry-pick, reset, revert, hooks
└── *.jpg                    ← Ảnh chụp tài liệu tham khảo
```

---

## 🗺️ Lộ Trình Học

```
1. Git Basics (init → commit → log)
   ↓
2. Branching & Merging (làm việc song song)
   ↓
3. Remote & GitHub (push, pull, PR workflow)
   ↓
4. Advanced (stash, rebase, cherry-pick, hooks)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap chi tiết: `DE_Hub/roadmap/level-1-beginner/05_git/`
- 💻 Bài tập thực hành: `DE_Hub/practice/git/`
- 📊 Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## ⚡ Cheatsheet Nhanh

```bash
# --- Cơ bản ---
git init                    # Tạo repo mới
git clone <url>             # Clone repo từ remote
git status                  # Xem trạng thái
git add .                   # Stage tất cả thay đổi
git commit -m "message"     # Commit với message
git log --oneline           # Xem lịch sử commit

# --- Branch ---
git branch <name>           # Tạo branch mới
git checkout <name>         # Chuyển branch
git checkout -b <name>      # Tạo + chuyển branch
git merge <name>            # Merge branch vào branch hiện tại

# --- Remote ---
git remote add origin <url> # Thêm remote
git push origin main        # Push lên remote
git pull origin main        # Pull từ remote
git fetch                   # Lấy thông tin remote (không merge)

# --- Hữu ích ---
git stash                   # Cất thay đổi tạm
git stash pop               # Lấy lại thay đổi đã cất
git diff                    # Xem thay đổi
git reset --soft HEAD~1     # Undo commit gần nhất (giữ code)
```

---

## 📚 Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| Git Official Docs | Reference | https://git-scm.com/doc |
| Learn Git Branching | Interactive | https://learngitbranching.js.org |
| GitHub Skills | Courses | https://skills.github.com |
| Oh My Git! | Game | https://ohmygit.org |
