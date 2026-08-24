# 📘 API & Networking — Manual Tổng Quan

> Folder này chứa kiến thức về HTTP, REST API, Authentication và Networking cơ bản — kỹ năng thiết yếu khi Data Engineer cần thu thập dữ liệu từ các nguồn bên ngoài.

---

## 🎯 Mục Tiêu

- Hiểu HTTP request/response cycle
- Gọi REST API với Python (requests)
- Xử lý pagination, rate limiting
- Hiểu Authentication: API Key, Bearer Token, OAuth2
- Networking basics: TCP/IP, DNS, Load Balancing

---

## 📂 Cấu Trúc Folder

```
API_Networking/
└── manual/
    ├── README.md              ← 📘 Bạn đang ở đây
    ├── 01_http_basics.md      ← HTTP methods, status codes, headers
    ├── 02_rest_api.md         ← REST conventions, pagination, rate limiting
    ├── 03_authentication.md   ← API Key, Bearer Token, OAuth2
    └── 04_networking.md       ← TCP/IP, DNS, Load Balancing, Ports
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap: `DE_Hub/roadmap/level-1-beginner/06_api_networking/`

---

## ⚡ Quick Reference

### HTTP Methods

| Method | Mục đích | Ví dụ |
|--------|---------|-------|
| `GET` | Lấy data | `GET /api/users` |
| `POST` | Tạo mới | `POST /api/users` |
| `PUT` | Cập nhật toàn bộ | `PUT /api/users/1` |
| `PATCH` | Cập nhật 1 phần | `PATCH /api/users/1` |
| `DELETE` | Xóa | `DELETE /api/users/1` |

### Status Codes

| Code | Ý nghĩa | Ghi chú |
|------|---------|---------|
| `200` | OK | Thành công |
| `201` | Created | Tạo mới thành công |
| `400` | Bad Request | Request sai format |
| `401` | Unauthorized | Chưa đăng nhập |
| `403` | Forbidden | Không có quyền |
| `404` | Not Found | Resource không tồn tại |
| `429` | Too Many Requests | Rate limited |
| `500` | Internal Server Error | Lỗi server |

### Python requests cơ bản

```python
import requests

# GET
response = requests.get("https://api.example.com/data")
data = response.json()

# POST
response = requests.post(
    "https://api.example.com/data",
    json={"name": "test"},
    headers={"Authorization": "Bearer TOKEN"}
)

# Xử lý lỗi
response.raise_for_status()  # Raise exception nếu status >= 400
```

---

## 📚 Tài Nguyên

| Nguồn | Link |
|-------|------|
| HTTPie (test API) | https://httpie.io |
| Postman | https://www.postman.com |
| JSONPlaceholder (fake API) | https://jsonplaceholder.typicode.com |
| HTTP Status Dogs 🐕 | https://httpstatusdogs.com |
