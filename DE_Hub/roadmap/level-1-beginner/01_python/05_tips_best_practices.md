## 5. Tips & Best Practices

### Code Style
- Tuân thủ **PEP 8** — dùng `ruff` hoặc `flake8` để lint
- Format code bằng **Black** hoặc **Ruff formatter**
- Dùng **type hints** ở mọi nơi
- Đặt tên biến/function rõ ràng, có ý nghĩa

### Performance
- Profile trước khi optimize: dùng `cProfile` hoặc `line_profiler`
- Dùng generator cho data lớn
- Tránh loop khi có thể — dùng vectorized operations (pandas/numpy)
- Dùng `__slots__` trong class nếu tạo nhiều instances

### Project Structure
```
project/
├── src/
│   └── pipeline/
│       ├── __init__.py
│       ├── extract.py
│       ├── transform.py
│       └── load.py
├── tests/
│   ├── test_extract.py
│   ├── test_transform.py
│   └── test_load.py
├── config/
│   └── settings.py
├── pyproject.toml
├── README.md
└── .env
```

---
