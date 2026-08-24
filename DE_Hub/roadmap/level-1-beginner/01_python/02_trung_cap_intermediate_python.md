## 2. Trung cấp — Intermediate Python

### 2.1 OOP (Object-Oriented Programming)

```python
from abc import ABC, abstractmethod

class DataSource(ABC):
    """Abstract base class cho data sources."""

    @abstractmethod
    def extract(self) -> list[dict]:
        pass

    @abstractmethod
    def validate(self) -> bool:
        pass


class PostgresSource(DataSource):
    def __init__(self, connection_string: str, table: str):
        self.conn_str = connection_string
        self.table = table
        self._data = None

    def extract(self) -> list[dict]:
        # Implementation
        pass

    def validate(self) -> bool:
        return self._data is not None and len(self._data) > 0

    @property
    def row_count(self) -> int:
        return len(self._data) if self._data else 0
```

**Cần nắm:**
- `class`, `__init__`, `self`
- Inheritance (kế thừa), `super()`
- Abstract class (`ABC`, `@abstractmethod`)
- `@property`, `@staticmethod`, `@classmethod`
- Dunder methods: `__repr__`, `__str__`, `__len__`, `__enter__`, `__exit__`

### 2.2 Error Handling

```python
import logging

logger = logging.getLogger(__name__)

def load_data(path: str) -> dict:
    try:
        with open(path, 'r') as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        logger.error(f"File not found: {path}")
        raise
    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON in {path}: {e}")
        raise
    finally:
        logger.info(f"Finished processing {path}")


# Custom Exception
class DataQualityError(Exception):
    """Raised when data quality checks fail."""
    def __init__(self, check_name: str, details: str):
        self.check_name = check_name
        super().__init__(f"Quality check '{check_name}' failed: {details}")
```

**⚠️ Lưu ý:**
- KHÔNG bao giờ dùng bare `except:` — luôn catch exception cụ thể
- Dùng `logging` thay vì `print()` trong production code
- Tạo custom exceptions cho domain-specific errors

### 2.3 File I/O

```python
import csv
import json

# === CSV ===
# Đọc
with open("data.csv", "r", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        process(row)  # row là dict

# Ghi
with open("output.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["id", "name", "value"])
    writer.writeheader()
    writer.writerows(data)

# === JSON ===
# Đọc
with open("config.json") as f:
    config = json.load(f)

# Ghi
with open("result.json", "w") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

# === JSON Lines (.jsonl) — phổ biến trong DE ===
def read_jsonl(path):
    with open(path) as f:
        for line in f:
            yield json.loads(line)
```

**⚠️ Lưu ý:**
- Luôn dùng `encoding="utf-8"` khi đọc/ghi file
- JSONL (JSON Lines) rất phổ biến trong data pipeline — mỗi dòng là 1 JSON object
- Dùng `with` statement (context manager) để tự động đóng file

### 2.4 Modules & Packages

```
my_pipeline/
├── __init__.py
├── extractors/
│   ├── __init__.py
│   ├── base.py
│   ├── postgres.py
│   └── api.py
├── transformers/
│   ├── __init__.py
│   └── cleaner.py
├── loaders/
│   ├── __init__.py
│   └── warehouse.py
├── utils/
│   ├── __init__.py
│   └── helpers.py
└── config.py
```

- Tổ chức code thành packages có structure rõ ràng
- Dùng relative imports: `from .base import DataSource`
- `__init__.py` để đánh dấu directory là Python package

### 2.5 Virtual Environment

```bash
# venv (built-in)
python -m venv .venv
source .venv/bin/activate    # Linux/Mac
.venv\Scripts\activate       # Windows

# pip
pip install pandas requests
pip freeze > requirements.txt
pip install -r requirements.txt

# Poetry (modern alternative)
poetry init
poetry add pandas requests
poetry install
```

**⚠️ Lưu ý:**
- **LUÔN** dùng virtual environment — KHÔNG install packages globally
- Dùng `requirements.txt` hoặc `pyproject.toml` để quản lý dependencies
- Pin version cụ thể: `pandas==2.1.0` thay vì `pandas`

---
