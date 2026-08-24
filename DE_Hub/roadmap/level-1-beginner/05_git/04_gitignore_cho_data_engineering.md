## 4. .gitignore cho Data Engineering

```gitignore
# Python
__pycache__/
*.pyc
.venv/
*.egg-info/

# Data files — KHÔNG commit data vào Git
*.csv
*.parquet
*.json
data/raw/
data/processed/

# Secrets
.env
*.pem
credentials/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db

# Logs
*.log
logs/
```

**⚠️ Lưu ý:**
- **KHÔNG commit data files** vào Git (dùng DVC hoặc cloud storage)
- **KHÔNG commit secrets** (.env, keys, passwords)
- Commit `.gitignore` ngay khi tạo repo

---
