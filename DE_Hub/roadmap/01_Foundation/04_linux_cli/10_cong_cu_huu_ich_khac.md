## 10. Công cụ hữu ích khác

| Công cụ | Mục đích |
|---|---|
| `jq` | Xử lý JSON trên CLI |
| `curl` / `wget` | Download file / gọi API |
| `tar` / `gzip` | Nén / giải nén file |
| `tmux` / `screen` | Terminal multiplexer |
| `watch` | Chạy lặp command |
| `xargs` | Truyền output làm arguments |

```bash
# jq — JSON processor
cat data.json | jq '.results[] | {name: .name, age: .age}'
curl -s api.example.com/data | jq '.items | length'

# tar
tar -czf backup.tar.gz folder/       # Nén
tar -xzf backup.tar.gz               # Giải nén

# tmux
tmux new -s pipeline                  # Tạo session
tmux attach -t pipeline               # Attach session
# Ctrl+B, D → Detach
```

---
