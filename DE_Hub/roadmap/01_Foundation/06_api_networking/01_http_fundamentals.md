## 1. HTTP Fundamentals

### Request Methods

| Method | Mục đích | Idempotent? | Ví dụ |
|---|---|---|---|
| `GET` | Lấy dữ liệu | ✅ | Lấy danh sách users |
| `POST` | Tạo mới | ❌ | Tạo record mới |
| `PUT` | Update toàn bộ | ✅ | Update user info |
| `PATCH` | Update 1 phần | ❌ | Update email only |
| `DELETE` | Xóa | ✅ | Xóa record |

### Status Codes

| Range | Ý nghĩa | Ví dụ |
|---|---|---|
| `2xx` | Thành công | `200 OK`, `201 Created` |
| `3xx` | Redirect | `301 Moved`, `304 Not Modified` |
| `4xx` | Client error | `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `429 Too Many Requests` |
| `5xx` | Server error | `500 Internal Error`, `502 Bad Gateway`, `503 Unavailable` |

**⚠️ Cho DE:** Quan trọng nhất là xử lý `429 (Rate Limit)` và `5xx (Server Error)` — cần retry logic.

---
