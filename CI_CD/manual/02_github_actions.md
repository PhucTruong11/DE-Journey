# 📖 GitHub Actions — CI/CD với GitHub

## Cấu trúc cơ bản

File workflow đặt tại: `.github/workflows/ci.yml`

```yaml
name: CI Pipeline              # Tên workflow

on:                             # Trigger khi nào?
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:                           # Các jobs cần chạy
  test:
    runs-on: ubuntu-latest      # Chạy trên máy ảo Ubuntu
    steps:
      - uses: actions/checkout@v4            # Checkout code
      - uses: actions/setup-python@v5        # Cài Python
        with:
          python-version: '3.11'
      - run: pip install -r requirements.txt # Cài dependencies
      - run: pytest tests/                   # Chạy tests
```

## Ví dụ: CI cho Data Pipeline (Python + SQL)

```yaml
name: Data Pipeline CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: pip install black flake8
      - run: black --check .
      - run: flake8 .

  test:
    runs-on: ubuntu-latest
    needs: lint                          # Chạy sau lint pass
    services:
      postgres:                          # Chạy PostgreSQL cho test
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: pip install -r requirements.txt
      - run: pytest tests/ -v
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/postgres

  build:
    runs-on: ubuntu-latest
    needs: test                          # Chạy sau test pass
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t my-pipeline .
```

## Các khái niệm quan trọng

| Khái niệm | Giải thích |
|-----------|-----------|
| **Workflow** | File YAML định nghĩa pipeline CI/CD |
| **Event/Trigger** | Sự kiện kích hoạt workflow (push, PR, schedule) |
| **Job** | Một nhóm steps chạy trên cùng runner |
| **Step** | Một hành động đơn lẻ (run command, use action) |
| **Action** | Module tái sử dụng (VD: `actions/checkout`) |
| **Runner** | Máy ảo chạy jobs (GitHub-hosted hoặc self-hosted) |
| **Secret** | Biến bí mật (API keys, passwords) |
| **Artifact** | File output từ job (logs, reports) |
