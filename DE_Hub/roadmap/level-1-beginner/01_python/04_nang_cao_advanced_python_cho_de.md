## 4. Nâng cao — Advanced Python cho DE

### 4.1 Decorators

```python
import time
import functools

def timer(func):
    """Đo thời gian chạy của function."""
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.2f}s")
        return result
    return wrapper

def retry(max_attempts=3, delay=1):
    """Retry decorator cho các operations có thể fail."""
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    if attempt == max_attempts:
                        raise
                    time.sleep(delay * attempt)
        return wrapper
    return decorator

@timer
@retry(max_attempts=3)
def fetch_data(url):
    return requests.get(url).json()
```

### 4.2 Context Managers

```python
from contextlib import contextmanager

@contextmanager
def database_connection(conn_string):
    """Quản lý database connection lifecycle."""
    conn = create_connection(conn_string)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

# Sử dụng
with database_connection("postgresql://...") as conn:
    conn.execute("INSERT INTO ...")
```

### 4.3 Concurrency — Xử lý song song

```python
# Threading — cho I/O-bound tasks (API calls, file I/O)
from concurrent.futures import ThreadPoolExecutor

def fetch_page(page_num):
    return requests.get(f"/api/data?page={page_num}").json()

with ThreadPoolExecutor(max_workers=10) as executor:
    results = list(executor.map(fetch_page, range(1, 101)))

# Multiprocessing — cho CPU-bound tasks (data transformation)
from concurrent.futures import ProcessPoolExecutor

def transform_chunk(chunk):
    return heavy_computation(chunk)

with ProcessPoolExecutor(max_workers=4) as executor:
    results = list(executor.map(transform_chunk, data_chunks))

# Async — cho high-concurrency I/O
import asyncio
import aiohttp

async def fetch_all(urls):
    async with aiohttp.ClientSession() as session:
        tasks = [session.get(url) for url in urls]
        responses = await asyncio.gather(*tasks)
        return [await r.json() for r in responses]

results = asyncio.run(fetch_all(url_list))
```

**⚠️ Lưu ý:**
- **Threading**: dùng cho I/O-bound (gọi API, đọc file, query DB)
- **Multiprocessing**: dùng cho CPU-bound (transform data nặng)
- **Async**: dùng khi cần xử lý rất nhiều I/O concurrent
- GIL (Global Interpreter Lock) khiến threading không tăng tốc CPU-bound tasks

### 4.4 Testing

```python
# pytest — framework testing phổ biến nhất
import pytest

def test_transform_data():
    input_data = [{"name": " An ", "age": "25"}]
    result = transform(input_data)
    assert result == [{"name": "an", "age": 25}]

def test_transform_empty():
    assert transform([]) == []

def test_transform_invalid_raises():
    with pytest.raises(ValueError):
        transform([{"name": None}])

# Fixtures — setup/teardown
@pytest.fixture
def sample_data():
    return pd.DataFrame({
        "id": [1, 2, 3],
        "value": [10, 20, 30]
    })

def test_aggregation(sample_data):
    result = aggregate(sample_data)
    assert result["total"] == 60

# Parametrize — test nhiều cases
@pytest.mark.parametrize("input,expected", [
    ("2024-01-15", "2024-01-15"),
    ("15/01/2024", "2024-01-15"),
    ("Jan 15, 2024", "2024-01-15"),
])
def test_parse_date(input, expected):
    assert parse_date(input) == expected
```

---
