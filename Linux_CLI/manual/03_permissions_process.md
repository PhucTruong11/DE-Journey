# 📖 Permissions, Process & Cron

## File Permissions

```
-rwxr-xr-- 1 user group 1234 Aug 24 file.txt
│├──┤├──┤├──┤
│ │    │    └── Others: r-- (read only)
│ │    └── Group: r-x (read + execute)
│ └── Owner: rwx (read + write + execute)
└── File type: - (file), d (directory), l (link)
```

```bash
chmod 755 script.sh        # Owner: rwx, Group: r-x, Others: r-x
chmod +x script.sh         # Thêm quyền execute
chmod 644 data.csv         # Owner: rw, Group: r, Others: r
chown user:group file.txt  # Đổi owner
```

| Số | Quyền |
|----|-------|
| 7 | rwx (read + write + execute) |
| 6 | rw- (read + write) |
| 5 | r-x (read + execute) |
| 4 | r-- (read only) |
| 0 | --- (no permission) |

## Process Management

```bash
ps aux                     # Liệt kê tất cả process
ps aux | grep python       # Tìm process Python
top                        # Monitor CPU/RAM realtime
htop                       # Monitor (đẹp hơn top)
kill PID                   # Dừng process
kill -9 PID                # Force kill
nohup python etl.py &      # Chạy background (không dừng khi tắt terminal)
jobs                       # Liệt kê background jobs
```

## Cron Jobs — Lập Lịch Tự Động

```bash
crontab -e                 # Mở editor cron
crontab -l                 # Xem cron hiện tại
```

### Cú pháp Cron

```
┌───────── minute (0-59)
│ ┌───────── hour (0-23)
│ │ ┌───────── day of month (1-31)
│ │ │ ┌───────── month (1-12)
│ │ │ │ ┌───────── day of week (0-6, 0=Sunday)
│ │ │ │ │
* * * * * command
```

```bash
# Chạy ETL hàng ngày lúc 6:00 AM
0 6 * * * /usr/bin/python3 /home/user/etl.py >> /var/log/etl.log 2>&1

# Chạy mỗi 30 phút
*/30 * * * * /scripts/check_data.sh

# Chạy lúc 9:00 AM thứ 2-6
0 9 * * 1-5 /scripts/daily_report.sh
```

---

## 💡 Tips

- `2>&1` redirect stderr vào stdout (gộp log)
- Luôn dùng **absolute path** trong cron (cron không có PATH như terminal)
- `nohup command &` cho script chạy lâu trên server
