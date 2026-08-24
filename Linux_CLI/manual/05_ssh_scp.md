# 📖 SSH & SCP — Kết Nối Remote Server

## SSH — Secure Shell

```bash
# Kết nối cơ bản
ssh user@192.168.1.100
ssh user@server.example.com

# Kết nối với port cụ thể
ssh -p 2222 user@server.example.com

# Chạy lệnh remote (không cần login shell)
ssh user@server "ls -la /data"
ssh user@server "df -h && free -m"
```

## SSH Key — Đăng nhập không cần password

```bash
# 1. Tạo SSH key
ssh-keygen -t ed25519 -C "your-email@example.com"

# 2. Copy public key lên server
ssh-copy-id user@server

# 3. Giờ login không cần password
ssh user@server
```

## SCP — Copy file giữa local và server

```bash
# Local → Server
scp file.csv user@server:/data/
scp -r folder/ user@server:/data/       # Copy folder

# Server → Local
scp user@server:/data/result.csv ./
scp -r user@server:/data/output/ ./     # Copy folder
```

## SSH Config — Shortcut cho connections

```bash
# File: ~/.ssh/config
Host myserver
    HostName 192.168.1.100
    User admin
    Port 22
    IdentityFile ~/.ssh/id_ed25519

Host production
    HostName prod.example.com
    User deploy
    Port 2222
```

```bash
# Giờ chỉ cần:
ssh myserver           # Thay vì ssh admin@192.168.1.100
scp file.csv myserver:/data/
```

---

## 💡 Tips

- Luôn dùng **SSH key** thay vì password (bảo mật hơn)
- `~/.ssh/config` giúp tiết kiệm rất nhiều thời gian
- `rsync` tốt hơn `scp` cho file lớn (hỗ trợ resume, delta sync)
