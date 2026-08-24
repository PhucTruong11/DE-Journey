## 6. Process Management

```bash
# Xem processes
ps aux                          # Tất cả processes
ps aux | grep python            # Filter process Python
top                             # Monitor real-time
htop                            # Monitor (đẹp hơn top)

# Background & Foreground
python pipeline.py &            # Chạy background
nohup python pipeline.py &     # Chạy background, không bị kill khi logout
jobs                            # Xem background jobs
fg %1                           # Đưa job 1 lên foreground
kill PID                        # Kill process
kill -9 PID                     # Force kill

# System info
free -h                         # RAM usage
df -h                           # Disk usage
uptime                          # System uptime
```

---
