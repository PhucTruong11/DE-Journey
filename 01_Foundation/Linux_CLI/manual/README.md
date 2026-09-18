# 📘 Linux & Command Line — Manual Tổng Quan

> Folder này chứa tài liệu học Linux CLI & Bash scripting — kỹ năng thiết yếu cho Data Engineer khi làm việc với server, cloud, và container.

---

## 🎯 Mục Tiêu

- Thành thạo navigation, file management trên terminal
- Sử dụng text processing: grep, awk, sed
- Quản lý permissions, process
- Viết Bash script cơ bản
- SSH/SCP để kết nối remote server

---

## 📂 Cấu Trúc Folder

```
Linux_CLI/
└── manual/
    ├── README.md                  ← 📘 Bạn đang ở đây
    ├── 01_navigation_files.md     ← ls, cd, cp, mv, rm, find, mkdir
    ├── 02_text_processing.md      ← grep, awk, sed, cat, head, tail, wc, sort
    ├── 03_permissions_process.md  ← chmod, chown, ps, kill, top, cron
    ├── 04_bash_scripting.md       ← Variables, if/else, loops, functions
    └── 05_ssh_scp.md              ← SSH, SCP, SSH key, remote commands
```

---

## 🗺️ Lộ Trình Học

```
1. Navigation & Files (di chuyển, tạo/xóa file & folder)
   ↓
2. Text Processing (grep, awk, sed — xử lý log, data)
   ↓
3. Permissions & Process (quản lý quyền, tiến trình, cron)
   ↓
4. Bash Scripting (tự động hóa task)
   ↓
5. SSH & SCP (kết nối server remote)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap: `DE_Hub/roadmap/level-1-beginner/04_linux_cli/`

---

## ⚡ Top 20 Lệnh Thường Dùng

```bash
# Navigation
ls -la               # Liệt kê chi tiết (bao gồm hidden files)
cd /path/to/dir      # Di chuyển
pwd                  # Đường dẫn hiện tại

# File
cp file.txt copy.txt # Copy file
mv old.txt new.txt   # Đổi tên / di chuyển
rm file.txt          # Xóa file
rm -rf folder/       # Xóa folder (NGUY HIỂM)
mkdir -p a/b/c       # Tạo nested folders
touch file.txt       # Tạo file rỗng

# Xem nội dung
cat file.txt         # Xem toàn bộ
head -20 file.txt    # 20 dòng đầu
tail -f log.txt      # Follow log realtime
less file.txt        # Xem từng trang

# Tìm kiếm
grep "error" log.txt          # Tìm text trong file
grep -r "TODO" ./src          # Tìm recursive trong folder
find . -name "*.py"           # Tìm file theo tên
find . -size +100M            # Tìm file > 100MB

# Khác
wc -l file.txt       # Đếm số dòng
du -sh folder/        # Kích thước folder
df -h                 # Dung lượng disk
chmod 755 script.sh   # Đặt quyền thực thi
```

---

## 📚 Tài Nguyên

| Nguồn | Link |
|-------|------|
| Linux Command Library | https://linuxcommandlibrary.com |
| OverTheWire Bandit | https://overthewire.org/wargames/bandit/ |
| explainshell.com | https://explainshell.com |
