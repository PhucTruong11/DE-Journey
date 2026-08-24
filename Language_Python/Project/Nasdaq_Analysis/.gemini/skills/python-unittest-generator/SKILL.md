---
name: python-unittest-generator
description: Tự động tạo các bản test (Unit Tests) cho code Python bằng pytest hoặc unittest. Sử dụng khi người dùng muốn viết test cho một file, một hàm hoặc toàn bộ dự án để đảm bảo chất lượng code.
---

# Python Unit Test Generator

Kỹ năng này giúp biến các đoạn code Python thành các bài kiểm tra tự động một cách nhanh chóng, chính xác và chuyên nghiệp.

## Quy trình thực hiện

1. **Phân tích Code:**
   - Đọc file mã nguồn mà người dùng yêu cầu.
   - Xác định các hàm, lớp (class) và các thành phần logic quan trọng.
   - Đặc biệt chú ý đến các phụ thuộc bên ngoài (External Dependencies) như: Filesystem, API, Database để chuẩn bị Mocking.

2. **Lựa chọn Framework:**
   - **Mặc định:** Sử dụng `pytest`.
   - **Ngoại lệ:** Sử dụng `unittest` nếu project đã có cấu trúc `unittest` từ trước.

3. **Tạo nội dung Test:**
   - **Tên file:** `test_<tên_file_gốc>.py`.
   - **Tên hàm:** `test_<tên_hàm_gốc>_<trường_hợp_kiểm_tra>`.
   - **Cấu trúc:** Sử dụng mô hình **AAA** (Arrange - Act - Assert).
   - **Edge Cases:** Kiểm tra giá trị None, chuỗi rỗng, số âm, danh sách trống, và các biệt lệ (Exceptions).

4. **Mocking & Fixtures:**
   - Sử dụng `pytest.fixture` để tạo dữ liệu giả lập bền vững.
   - Sử dụng `unittest.mock.patch` để "chặn" các lệnh gọi ra ngoài (như đọc file CSV trong dự án Nasdaq).

## Ví dụ mẫu

### 1. Test một hàm xử lý dữ liệu (không phụ thuộc)
```python
# Code gốc: def add(a, b): return a + b

def test_add_success():
    assert add(1, 2) == 3

def test_add_negative_numbers():
    assert add(-1, -1) == -2
```

### 2. Test hàm đọc file CSV (có sử dụng Mock)
```python
from unittest.mock import patch, MagicMock
import pandas as pd

@patch('pandas.read_csv')
def test_load_nasdaq_data(mock_read_csv):
    # Arrange
    mock_df = pd.DataFrame({'symbol': ['AAPL'], 'price': [150]})
    mock_read_csv.return_value = mock_df
    
    # Act
    result = load_data('dummy.csv')
    
    # Assert
    assert len(result) == 1
    assert result['symbol'][0] == 'AAPL'
```

## Hướng dẫn chạy Test

Sau khi tạo file test, hãy hướng dẫn người dùng:
1. Cài đặt công cụ: `pip install pytest pytest-cov`
2. Chạy test: `pytest` hoặc `pytest tests/test_logic.py`
3. Xem độ bao phủ (Coverage): `pytest --cov=.`

## Nguyên tắc cho AI
- Luôn tạo thư mục `tests/` nếu dự án chưa có để giữ code sạch sẽ.
- Nếu code gốc quá phức tạp, hãy chia nhỏ các bản test ra thay vì viết một hàm test khổng lồ.
- Tuyệt đối không để test thực sự ghi đè vào file dữ liệu thật của người dùng.
