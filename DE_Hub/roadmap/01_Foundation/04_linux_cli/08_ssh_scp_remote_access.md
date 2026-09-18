## 8. SSH & SCP — Remote Access

```bash
# SSH — kết nối remote server
ssh user@192.168.1.100
ssh -i ~/.ssh/my_key.pem user@server.com
ssh -p 2222 user@server.com     # Port khác 22

# SSH config (~/.ssh/config)
# Host myserver
#     HostName 192.168.1.100
#     User data_engineer
#     IdentityFile ~/.ssh/my_key.pem
# → Sau đó chỉ cần: ssh myserver

# SCP — copy file qua SSH
scp file.csv user@server:/home/user/data/
scp user@server:/data/result.csv ./local/
scp -r folder/ user@server:/data/           # Copy thư mục

# rsync — sync file (thông minh hơn scp)
rsync -avz ./data/ user@server:/data/
# -a: archive mode, -v: verbose, -z: compress
```

---
