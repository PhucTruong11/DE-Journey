# 📖 REST API — Pagination, Rate Limiting

## REST Conventions

```
GET    /api/users          → Lấy danh sách users
GET    /api/users/123      → Lấy user id=123
POST   /api/users          → Tạo user mới
PUT    /api/users/123      → Cập nhật user 123
DELETE /api/users/123      → Xóa user 123
```

## Pagination — Xử lý dữ liệu nhiều trang

```python
import requests

def fetch_all_pages(base_url):
    all_data = []
    page = 1

    while True:
        response = requests.get(base_url, params={"page": page, "per_page": 100})
        data = response.json()

        if not data["results"]:    # Hết data
            break

        all_data.extend(data["results"])
        page += 1

    return all_data
```

### Các kiểu Pagination

| Kiểu | Cách dùng | Ví dụ |
|------|----------|-------|
| **Offset** | `?page=2&limit=50` | Phổ biến nhất |
| **Cursor** | `?cursor=abc123` | Tốt hơn cho data lớn |
| **Link header** | `Link: <url>; rel="next"` | GitHub API style |

## Rate Limiting — Tránh bị chặn

```python
import time

def fetch_with_rate_limit(urls, delay=1):
    results = []
    for url in urls:
        response = requests.get(url)

        if response.status_code == 429:       # Too Many Requests
            retry_after = int(response.headers.get("Retry-After", 60))
            print(f"Rate limited! Đợi {retry_after}s...")
            time.sleep(retry_after)
            response = requests.get(url)      # Thử lại

        results.append(response.json())
        time.sleep(delay)                     # Delay giữa requests

    return results
```

## Retry với Exponential Backoff

```python
import time

def fetch_with_retry(url, max_retries=3):
    for attempt in range(max_retries):
        try:
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            wait = 2 ** attempt      # 1s, 2s, 4s
            print(f"Attempt {attempt+1} failed, retrying in {wait}s...")
            time.sleep(wait)
    raise Exception(f"Failed after {max_retries} attempts")
```
