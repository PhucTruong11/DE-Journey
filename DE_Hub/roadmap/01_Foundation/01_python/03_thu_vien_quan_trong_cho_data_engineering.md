## 3. Thư viện quan trọng cho Data Engineering

### 3.1 Pandas — Xử lý dữ liệu dạng bảng

```python
import pandas as pd

# Đọc data
df = pd.read_csv("sales.csv")
df = pd.read_json("data.json")
df = pd.read_parquet("data.parquet")  # format phổ biến trong DE
df = pd.read_sql("SELECT * FROM users", connection)

# Xem data
df.head()
df.info()
df.describe()
df.shape         # (rows, cols)
df.dtypes        # data types
df.isnull().sum() # đếm null values

# Filter & Select
active_users = df[df["status"] == "active"]
selected = df[["name", "email", "created_at"]]
filtered = df.query("age > 25 and city == 'HCM'")

# Transform
df["full_name"] = df["first_name"] + " " + df["last_name"]
df["created_date"] = pd.to_datetime(df["created_at"]).dt.date
df["revenue_k"] = df["revenue"] / 1000

# Aggregation
summary = df.groupby("department").agg(
    total_revenue=("revenue", "sum"),
    avg_salary=("salary", "mean"),
    employee_count=("id", "count")
).reset_index()

# Join
result = pd.merge(orders, customers, on="customer_id", how="left")

# Pivot
pivot = df.pivot_table(
    values="revenue",
    index="month",
    columns="product",
    aggfunc="sum"
)

# Ghi data
df.to_csv("output.csv", index=False)
df.to_parquet("output.parquet", index=False)
df.to_json("output.json", orient="records", lines=True)
```

**⚠️ Lưu ý cho DE:**
- Pandas load **toàn bộ data vào RAM** — chỉ phù hợp cho data < vài GB
- Với data lớn hơn → dùng **PySpark**, **Polars**, hoặc **Dask**
- Luôn dùng **Parquet** thay vì CSV cho data pipeline (nhanh hơn, nhỏ hơn, có schema)
- Học cách dùng `chunksize` khi đọc file lớn:
  ```python
  for chunk in pd.read_csv("big_file.csv", chunksize=10000):
      process(chunk)
  ```

### 3.2 Requests — Gọi API

```python
import requests

# GET request
response = requests.get(
    "https://api.example.com/data",
    headers={"Authorization": "Bearer TOKEN"},
    params={"page": 1, "limit": 100}
)
response.raise_for_status()  # Raise error nếu status != 2xx
data = response.json()

# POST request
response = requests.post(
    "https://api.example.com/upload",
    json={"records": data_list}
)

# Session — tái sử dụng connection
session = requests.Session()
session.headers.update({"Authorization": "Bearer TOKEN"})
for page in range(1, 100):
    resp = session.get(f"/api/data?page={page}")
    process(resp.json())

# Retry logic
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

session = requests.Session()
retries = Retry(total=3, backoff_factor=1, status_forcelist=[500, 502, 503])
session.mount("https://", HTTPAdapter(max_retries=retries))
```

### 3.3 Các thư viện khác cần biết

| Thư viện | Mục đích | Khi nào dùng |
|---|---|---|
| `pathlib` | Xử lý file path | Thay thế `os.path` (modern hơn) |
| `datetime` | Xử lý ngày giờ | Timestamp, timezone |
| `os` / `sys` | System operations | Env vars, system info |
| `logging` | Logging | Thay thế print() |
| `typing` | Type hints | Code documentation |
| `dataclasses` | Data containers | Config objects, DTOs |
| `pydantic` | Data validation | API input/config validation |
| `boto3` | AWS SDK | Tương tác AWS services |
| `psycopg2` / `sqlalchemy` | Database connection | Kết nối PostgreSQL |
| `schedule` / `APScheduler` | Job scheduling | Lập lịch đơn giản |
| `pytest` | Testing | Unit test & integration test |
| `python-dotenv` | Env variables | Quản lý config |
| `polars` | DataFrame (fast) | Thay thế Pandas khi cần tốc độ |

### 3.4 Dataclasses & Pydantic

```python
# Dataclass — lightweight data container
from dataclasses import dataclass
from datetime import datetime

@dataclass
class PipelineConfig:
    source: str
    destination: str
    batch_size: int = 1000
    created_at: datetime = datetime.now()


# Pydantic — validation + serialization
from pydantic import BaseModel, validator

class RecordSchema(BaseModel):
    id: int
    name: str
    email: str
    amount: float

    @validator("email")
    def validate_email(cls, v):
        if "@" not in v:
            raise ValueError("Invalid email")
        return v.lower()

# Tự động validate khi khởi tạo
record = RecordSchema(id=1, name="An", email="an@test.com", amount=100.5)
```

---
