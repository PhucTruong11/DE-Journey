# 📖 CI/CD Cho Data Pipeline

## CI/CD khác gì khi áp dụng cho Data?

| Web App CI/CD | Data Pipeline CI/CD |
|--------------|-------------------|
| Test API endpoints | Test data transforms |
| Deploy web server | Deploy DAGs, dbt models |
| Monitor uptime | Monitor data quality |
| Rollback code | Rollback data (harder!) |

## Ví dụ CI/CD cho dbt

```yaml
name: dbt CI

on:
  pull_request:
    paths:
      - 'models/**'
      - 'tests/**'

jobs:
  dbt-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install dbt-postgres
      - run: dbt deps
      - run: dbt build --select state:modified+  # Chỉ build models thay đổi
      - run: dbt test                             # Chạy data tests
```

## Ví dụ CI/CD cho Airflow DAGs

```yaml
name: Airflow DAG CI

on:
  pull_request:
    paths:
      - 'dags/**'

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install apache-airflow
      - run: python -c "from airflow.models import DagBag; d=DagBag('dags/'); assert not d.import_errors"
      - run: pytest tests/dags/ -v
```

## Best Practices

1. **Test transforms riêng** — Unit test từng function, không cần chạy cả pipeline
2. **Dùng staging environment** — Test pipeline với data thật trước khi deploy prod
3. **Data tests** — Dùng dbt test hoặc Great Expectations để validate output
4. **Idempotency** — Pipeline chạy lại phải cho kết quả giống nhau
5. **Versioning** — Tag releases, dùng semver (v1.0.0)
