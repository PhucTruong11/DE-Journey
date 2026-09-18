# 📖 HTTP Basics

## HTTP Request/Response Cycle

```
Client (Python/Browser)              Server (API)
       │                                  │
       │── GET /api/users ──────────────→ │
       │   Headers: Authorization: ...    │
       │                                  │
       │←── 200 OK ──────────────────── │
       │    Body: [{"id": 1, "name":...}] │
```

## Headers Thường Gặp

```python
headers = {
    "Content-Type": "application/json",    # Format body
    "Authorization": "Bearer eyJhbG...",   # Authentication
    "Accept": "application/json",          # Format mong muốn nhận
    "User-Agent": "MyApp/1.0",            # Định danh client
}
```

## Query Parameters

```python
# GET /api/users?page=2&limit=50&sort=name
response = requests.get(
    "https://api.example.com/users",
    params={"page": 2, "limit": 50, "sort": "name"}
)
```

## Request Body (POST/PUT)

```python
# JSON body
response = requests.post(
    "https://api.example.com/users",
    json={"name": "Truong", "email": "truong@mail.com"}
)

# Form data
response = requests.post(
    "https://api.example.com/upload",
    data={"field": "value"},
    files={"file": open("data.csv", "rb")}
)
```

## Xử Lý Response

```python
response = requests.get(url)

response.status_code      # 200
response.json()           # Parse JSON → dict/list
response.text             # Raw text
response.headers          # Response headers
response.ok               # True nếu status < 400

# Xử lý lỗi
if response.status_code == 200:
    data = response.json()
elif response.status_code == 429:
    print("Rate limited! Đợi rồi thử lại...")
else:
    response.raise_for_status()
```
