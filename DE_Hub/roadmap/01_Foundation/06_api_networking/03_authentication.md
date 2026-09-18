## 3. Authentication

| Phương thức | Mô tả | Dùng khi |
|---|---|---|
| **API Key** | Key gửi trong header/query | Simple APIs |
| **Bearer Token** | JWT/OAuth token | Modern APIs |
| **Basic Auth** | Username:password encoded | Legacy systems |
| **OAuth 2.0** | Token-based authorization | Third-party APIs |

```python
# API Key
headers = {"X-API-Key": "your_api_key"}

# Bearer Token
headers = {"Authorization": "Bearer eyJhbGciOi..."}

# Basic Auth
from requests.auth import HTTPBasicAuth
response = requests.get(url, auth=HTTPBasicAuth("user", "pass"))
```

**⚠️ Lưu ý:**
- **KHÔNG hardcode** credentials trong code
- Dùng environment variables hoặc secret managers
- Dùng `.env` file (và thêm vào `.gitignore`)

---
