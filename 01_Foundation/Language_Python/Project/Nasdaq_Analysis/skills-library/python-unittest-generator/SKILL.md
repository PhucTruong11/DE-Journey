---
name: python-unittest-generator
description: Kỹ năng chuyên gia tự động tạo Unit Tests (pytest/unittest) cho mọi dự án Python. Hỗ trợ Mocking, Fixtures và kiểm tra độ bao phủ code.
---

# Python Unit Test Generator (Universal Edition)

Kỹ năng này giúp biến mã nguồn Python thành các bài kiểm tra tự động chuyên nghiệp, đảm bảo tính ổn định cho mọi loại dự án.

## Quy trình thực hiện

1. **Phân tích Mã nguồn:**
   - Xác định các hàm, lớp và logic nghiệp vụ.
   - Nhận diện các thành phần phụ thuộc bên ngoài (External Dependencies) cần giả lập: Filesystem, Network/API, Database, Biến môi trường.

2. **Cấu trúc Kiểm thử:**
   - **Framework:** Ưu tiên `pytest`. Sử dụng `unittest` nếu dự án yêu cầu.
   - **Mô hình AAA:** 
     - **Arrange:** Thiết lập dữ liệu/trạng thái mẫu.
     - **Act:** Thực thi hàm/phương thức cần test.
     - **Assert:** Kiểm tra kết quả có đúng mong đợi không.

3. **Kỹ thuật Nâng cao:**
   - **Fixtures:** Dùng `@pytest.fixture` để tái sử dụng dữ liệu mẫu.
   - **Mocking:** Dùng `unittest.mock` để chặn các tác vụ vào/ra (I/O) hoặc gọi API bên ngoài, giúp test chạy nhanh và độc lập.
   - **Edge Cases:** Luôn kiểm tra các giá trị biên (None, rỗng, lỗi ngoại lệ, kiểu dữ liệu sai).

## Ví dụ Tổng quát

### 1. Test logic xử lý (Không phụ thuộc)
```python
def test_process_data_success():
    input_data = [1, 2, 3]
    result = process_sum(input_data)
    assert result == 6

def test_process_data_empty():
    with pytest.raises(ValueError):
        process_sum([])
```

### 2. Test có Mocking (Giả lập gọi API/File)
```python
from unittest.mock import patch

@patch('requests.get')
def test_fetch_user_data(mock_get):
    # Giả lập phản hồi từ API
    mock_get.return_value.status_code = 200
    mock_get.return_value.json.return_value = {"id": 1, "name": "Admin"}
    
    result = get_user(1)
    assert result["name"] == "Admin"
```

## Hướng dẫn thực thi

Khi tạo xong file test, hãy hướng dẫn người dùng:
1. **Chạy test:** `pytest`
2. **Kiểm tra độ bao phủ:** `pytest --cov=. --cov-report=term-missing`
3. **Cài đặt công cụ (nếu thiếu):** `pip install pytest pytest-cov`

## Nguyên tắc cho AI
- Phải đảm bảo file test không làm thay đổi dữ liệu thực tế của người dùng.
- Tên file test luôn bắt đầu bằng `test_`.
- Nếu project lớn, đề xuất tạo cấu trúc thư mục `tests/` riêng biệt.
