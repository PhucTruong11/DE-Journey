## 2. REST API

### Cấu trúc URL
```
https://api.example.com/v2/users?page=1&limit=100&status=active
│       │                 │  │     │
│       │                 │  │     └── Query parameters
│       │                 │  └── Resource
│       │                 └── Version
│       └── Domain
└── Protocol
```

### Gọi API bằng Python

```python
import requests

# GET — lấy dữ liệu
response = requests.get(
    "https://api.example.com/v2/users",
    headers={"Authorization": "Bearer YOUR_TOKEN"},
    params={"page": 1, "limit": 100, "status": "active"},
    timeout=30  # Luôn set timeout!
)
response.raise_for_status()
data = response.json()

# POST — gửi dữ liệu
response = requests.post(
    "https://api.example.com/v2/records",
    json={"name": "An", "email": "an@test.com"},
    headers={"Content-Type": "application/json"}
)
```

### Pagination — Lấy data nhiều trang

```python
def fetch_all_pages(base_url, headers):
    """Fetch tất cả pages từ API."""
    all_data = []
    page = 1

    while True:
        resp = requests.get(
            base_url,
            headers=headers,
            params={"page": page, "limit": 100},
            timeout=30
        )
        resp.raise_for_status()
        result = resp.json()

        if not result["data"]:
            break

        all_data.extend(result["data"])
        page += 1

    return all_data
```

### Rate Limiting & Retry

```python
import time
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

session = requests.Session()
retries = Retry(
    total=3,
    backoff_factor=1,          # Wait: 1s, 2s, 4s
    status_forcelist=[429, 500, 502, 503, 504]
)
session.mount("https://", HTTPAdapter(max_retries=retries))

# Manual rate limiting
for item in items:
    response = session.get(f"/api/items/{item}")
    time.sleep(0.5)  # Max 2 requests/second
```

---
