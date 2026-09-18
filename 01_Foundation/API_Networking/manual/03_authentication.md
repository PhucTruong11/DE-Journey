# 📖 API Authentication

## 1. API Key — Đơn giản nhất

```python
# Qua query parameter
response = requests.get(
    "https://api.example.com/data",
    params={"api_key": "YOUR_KEY"}
)

# Qua header
response = requests.get(
    "https://api.example.com/data",
    headers={"X-API-Key": "YOUR_KEY"}
)
```

## 2. Bearer Token (JWT)

```python
TOKEN = "eyJhbGciOiJIUzI1NiIs..."

response = requests.get(
    "https://api.example.com/data",
    headers={"Authorization": f"Bearer {TOKEN}"}
)
```

## 3. OAuth2 — Dùng cho third-party access

```python
# Step 1: Lấy access token
token_response = requests.post(
    "https://auth.example.com/oauth/token",
    data={
        "client_id": "YOUR_CLIENT_ID",
        "client_secret": "YOUR_CLIENT_SECRET",
        "grant_type": "client_credentials",
    }
)
access_token = token_response.json()["access_token"]

# Step 2: Dùng token để gọi API
response = requests.get(
    "https://api.example.com/data",
    headers={"Authorization": f"Bearer {access_token}"}
)
```

## Bảo mật API Key

```python
# ❌ KHÔNG bao giờ hardcode trong code
API_KEY = "sk-12345abcdef"

# ✅ Dùng environment variable
import os
API_KEY = os.environ.get("API_KEY")

# ✅ Hoặc file .env (dùng python-dotenv)
from dotenv import load_dotenv
load_dotenv()
API_KEY = os.getenv("API_KEY")
```

```gitignore
# Luôn thêm vào .gitignore
.env
*.key
secrets/
```
