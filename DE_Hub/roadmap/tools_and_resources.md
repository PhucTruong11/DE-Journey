# 🧰 Tools, Apps & Websites cho Data Engineering

> Tổng hợp tất cả công cụ, phần mềm, website cần thiết để học Data Engineering.
> Chia theo mục đích sử dụng, có đánh giá mức độ ưu tiên.

---

## 📋 Mục lục

1. [IDE & Code Editor](#1-ide--code-editor)
2. [Database Tools](#2-database-tools)
3. [Terminal & Shell](#3-terminal--shell)
4. [Container & Virtualization](#4-container--virtualization)
5. [Cloud Platforms](#5-cloud-platforms)
6. [Data Pipeline & Orchestration](#6-data-pipeline--orchestration)
7. [Version Control & Collaboration](#7-version-control--collaboration)
8. [API Testing & Development](#8-api-testing--development)
9. [Data Visualization & BI](#9-data-visualization--bi)
10. [Monitoring & Observability](#10-monitoring--observability)
11. [Học tập & Luyện tập](#11-học-tập--luyện-tập)
12. [Productivity & Ghi chú](#12-productivity--ghi-chú)
13. [Tài nguyên miễn phí](#13-tài-nguyên-miễn-phí)

---

## 1. IDE & Code Editor

| Tool | Mục đích | Giá | Ưu tiên |
|---|---|---|---|
| **VS Code** | Code editor chính cho Python, SQL, Bash, YAML | Free | 🔴 Bắt buộc |
| **PyCharm** | Python IDE (debug, refactor mạnh) | Free (Community) | 🟡 Tùy chọn |
| **DataGrip** | SQL IDE chuyên nghiệp (JetBrains) | Paid (free cho student) | 🟡 Rất tốt |
| **Jupyter Notebook/Lab** | Interactive data exploration | Free | 🟡 Cho exploration |
| **Vim/Neovim** | Editor trên terminal (server) | Free | 🟢 Biết cơ bản |

### VS Code Extensions cần cài

| Extension | Mục đích |
|---|---|
| **Python** (Microsoft) | Python support, debugging, linting |
| **Pylance** | Python IntelliSense, type checking |
| **Python Debugger** | Debug Python code |
| **Ruff** | Python linter + formatter (thay flake8 + black) |
| **SQLTools** | SQL client trong VS Code |
| **SQLTools PostgreSQL** | PostgreSQL driver cho SQLTools |
| **Docker** | Docker file support, container management |
| **YAML** | YAML support (Airflow, Docker Compose, dbt) |
| **GitLens** | Git blame, history, compare |
| **Remote - SSH** | Code trên remote server |
| **Thunder Client** | API testing (thay Postman) |
| **Markdown Preview Enhanced** | Preview markdown files |
| **Even Better TOML** | TOML config files |
| **indent-rainbow** | Visualize indentation |
| **Material Icon Theme** | File icons đẹp |

---

## 2. Database Tools

### GUI Clients

| Tool | Databases hỗ trợ | Giá | Ưu tiên |
|---|---|---|---|
| **DBeaver** | Tất cả (Postgres, MySQL, MongoDB, Redis, ...) | Free (Community) | 🔴 Khuyên dùng |
| **pgAdmin 4** | PostgreSQL only | Free | 🟡 Official PG tool |
| **DataGrip** | Tất cả (JetBrains) | Paid | 🟡 Best UX |
| **TablePlus** | Multi-database, lightweight | Freemium | 🟢 macOS users |
| **MongoDB Compass** | MongoDB only | Free | 🟡 Khi học MongoDB |
| **RedisInsight** | Redis only | Free | 🟡 Khi học Redis |

### CLI Clients

| Tool | Mục đích |
|---|---|
| `psql` | PostgreSQL CLI client |
| `mysql` | MySQL CLI client |
| `mongosh` | MongoDB Shell |
| `redis-cli` | Redis CLI |

---

## 3. Terminal & Shell

| Tool | Platform | Giá | Mô tả |
|---|---|---|---|
| **Windows Terminal** | Windows | Free | Terminal hiện đại, tabs, profiles |
| **WSL2 (Ubuntu)** | Windows | Free | 🔴 **Bắt buộc** — Linux trên Windows |
| **Git Bash** | Windows | Free | Git + Bash commands |
| **iTerm2** | macOS | Free | Terminal tốt nhất cho Mac |
| **Oh My Zsh** | Linux/Mac | Free | Zsh framework, plugins, themes |
| **tmux** | Linux/Mac | Free | Terminal multiplexer |
| **Starship** | All | Free | Cross-shell prompt đẹp |

### Cài đặt WSL2 (Windows)

```powershell
# PowerShell (Admin)
wsl --install -d Ubuntu-22.04

# Sau khi cài xong, mở Ubuntu terminal
sudo apt update && sudo apt upgrade -y
sudo apt install python3-pip python3-venv git curl jq
```

> ⚠️ **Rất quan trọng cho Windows users:** Cài WSL2 + Ubuntu là bước đầu tiên. Hầu hết tools DE chạy tốt nhất trên Linux.

---

## 4. Container & Virtualization

| Tool | Mục đích | Giá | Ưu tiên |
|---|---|---|---|
| **Docker Desktop** | Chạy containers trên local | Free (personal) | 🔴 Bắt buộc |
| **Docker Compose** | Multi-container orchestration | Free (đi kèm Docker) | 🔴 Bắt buộc |
| **Podman** | Docker alternative (rootless) | Free | 🟢 Thay thế |
| **Rancher Desktop** | K8s + Docker alternative | Free | 🟢 Thay thế |
| **Minikube** | Local Kubernetes cluster | Free | 🟡 Khi học K8s |
| **k9s** | Kubernetes terminal UI | Free | 🟡 K8s management |
| **Lens** | Kubernetes GUI | Freemium | 🟢 K8s beginner |

---

## 5. Cloud Platforms

### Chọn 1 để focus (khuyên AWS hoặc GCP)

| Platform | Free Tier | Mô tả |
|---|---|---|
| **AWS** | 12 tháng free tier | S3, RDS, Redshift, Glue, Lambda |
| **GCP** | $300 credit (90 ngày) | BigQuery, GCS, Dataflow, Pub/Sub |
| **Azure** | $200 credit (30 ngày) | Blob Storage, Synapse, Data Factory |
| **Databricks Community** | Free | Spark + Delta Lake + Notebooks |
| **Snowflake** | $400 credit trial | Cloud Data Warehouse |
| **LocalStack** | Free (Community) | Simulate AWS locally (không tốn tiền) |

### Cloud CLI Tools

| Tool | Cloud | Cài đặt |
|---|---|---|
| `aws` CLI | AWS | `pip install awscli` |
| `gcloud` CLI | GCP | Download từ cloud.google.com |
| `az` CLI | Azure | Download từ Microsoft |
| `terraform` | Multi-cloud | Download từ terraform.io |

---

## 6. Data Pipeline & Orchestration

| Tool | Mục đích | Cài đặt | Ưu tiên |
|---|---|---|---|
| **Apache Airflow** | Workflow orchestration | Docker Compose | 🔴 Bắt buộc |
| **dbt** | SQL transformation & testing | `pip install dbt-core dbt-postgres` | 🟡 Nên học |
| **Apache Spark** | Big data processing | Docker / `pip install pyspark` | 🔴 Bắt buộc |
| **Apache Kafka** | Event streaming | Docker Compose | 🔴 Bắt buộc |
| **Great Expectations** | Data quality | `pip install great_expectations` | 🟡 Nên học |
| **Dagster** | Modern orchestrator | `pip install dagster dagster-webserver` | 🟢 Alternative |
| **Prefect** | Modern orchestrator | `pip install prefect` | 🟢 Alternative |
| **Apache Flink** | Stream processing | Docker | 🟡 Advanced |
| **Airbyte** | Data ingestion (EL) | Docker Compose | 🟢 Bổ sung |

---

## 7. Version Control & Collaboration

| Tool | Mục đích | Giá |
|---|---|---|
| **Git** | Version control | Free |
| **GitHub** | Remote repository + CI/CD | Free |
| **GitLab** | Self-hosted alternative | Free (Community) |
| **GitHub Actions** | CI/CD pipeline | Free (2000 min/month) |
| **Pre-commit** | Git hooks (auto lint/format) | Free |

### Pre-commit setup

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.3.0
    hooks:
      - id: ruff        # Linter
      - id: ruff-format # Formatter
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.5.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-json
```

```bash
pip install pre-commit
pre-commit install
```

---

## 8. API Testing & Development

| Tool | Mục đích | Giá |
|---|---|---|
| **Postman** | API testing GUI | Free |
| **Thunder Client** | API testing trong VS Code | Free |
| **curl** | API testing CLI | Free (built-in Linux) |
| **httpie** | curl thân thiện hơn | Free |
| **Swagger/OpenAPI** | API documentation | Free |

---

## 9. Data Visualization & BI

| Tool | Mục đích | Giá | Ưu tiên |
|---|---|---|---|
| **Apache Superset** | BI dashboards (open source) | Free | 🟡 Nên biết |
| **Metabase** | BI dashboards (easy setup) | Free (OSS) | 🟡 Nên biết |
| **Grafana** | Monitoring dashboards | Free | 🟡 Monitoring |
| **Looker Studio** | Google BI (previously Data Studio) | Free | 🟢 Nếu dùng GCP |
| **Power BI** | Microsoft BI | Free (Desktop) | 🟢 Nếu dùng Azure |
| **Streamlit** | Python data apps | Free | 🟢 Quick prototyping |

---

## 10. Monitoring & Observability

| Tool | Mục đích | Giá |
|---|---|---|
| **Grafana** | Dashboard & visualization | Free |
| **Prometheus** | Metrics collection | Free |
| **Loki** | Log aggregation | Free |
| **ELK Stack** | Elasticsearch + Logstash + Kibana | Free |
| **Datadog** | Full observability (SaaS) | Paid (free trial) |
| **Sentry** | Error tracking | Free tier |

---

## 11. Học tập & Luyện tập

### Luyện SQL

| Website | Mô tả | Giá |
|---|---|---|
| **[LeetCode](https://leetcode.com/problemset/database/)** | SQL problems (interview prep) | Free + Paid |
| **[HackerRank](https://www.hackerrank.com/domains/sql)** | SQL challenges by difficulty | Free |
| **[DataLemur](https://datalemur.com)** | SQL interview questions (by Nick Singh) | Free |
| **[SQLZoo](https://sqlzoo.net)** | Interactive SQL tutorial | Free |
| **[Mode SQL Tutorial](https://mode.com/sql-tutorial/)** | SQL analytics tutorial | Free |
| **[StrataScratch](https://www.stratascratch.com)** | SQL + Python interview Qs | Free + Paid |
| **[SQLBolt](https://sqlbolt.com)** | Interactive SQL lessons | Free |
| **[W3Schools SQL](https://www.w3schools.com/sql/)** | SQL reference & exercises | Free |

### Luyện Python

| Website | Mô tả | Giá |
|---|---|---|
| **[LeetCode](https://leetcode.com)** | Algorithm problems | Free + Paid |
| **[HackerRank Python](https://www.hackerrank.com/domains/python)** | Python challenges | Free |
| **[Codewars](https://www.codewars.com)** | Code challenges (kata) | Free |
| **[Exercism Python](https://exercism.org/tracks/python)** | Mentored learning | Free |
| **[Real Python](https://realpython.com)** | Tutorials & articles | Free + Paid |

### Khóa học

| Platform | Khóa học | Giá |
|---|---|---|
| **[Coursera](https://coursera.org)** | Google DE Professional Certificate | Paid (financial aid có) |
| **[Udemy](https://udemy.com)** | DE Bootcamp, Spark, Kafka courses | Paid (hay sale ~$10) |
| **[DataCamp](https://datacamp.com)** | DE skill tracks | Paid |
| **[Zach Wilson YouTube](https://youtube.com/@zachhwilson)** | Free DE bootcamp | Free |
| **[Seattle Data Guy](https://youtube.com/@SeattleDataGuy)** | DE content | Free |
| **[StartDataEngineering](https://www.startdataengineering.com)** | Hands-on DE tutorials | Free |
| **[DataTalks.Club](https://datatalks.club)** | DE Zoomcamp (free course) | Free |
| **[Andreas Kretz YouTube](https://youtube.com/@andreaskretz)** | DE fundamentals | Free |

### Sách

| Sách | Tác giả | Mua ở đâu |
|---|---|---|
| **Designing Data-Intensive Applications** | Martin Kleppmann | Amazon, O'Reilly |
| **Fundamentals of Data Engineering** | Joe Reis & Matt Housley | Amazon, O'Reilly |
| **The Data Warehouse Toolkit** | Ralph Kimball | Amazon |
| **Spark: The Definitive Guide** | Chambers & Zaharia | Amazon, O'Reilly |
| **Kafka: The Definitive Guide** | Narkhede et al. | Amazon, O'Reilly |
| **Data Pipelines Pocket Reference** | James Densmore | O'Reilly |
| **97 Things Every Data Engineer Should Know** | Tobias Macey | O'Reilly |

### Datasets cho practice

| Source | Mô tả | Link |
|---|---|---|
| **Kaggle** | Datasets + competitions | [kaggle.com/datasets](https://kaggle.com/datasets) |
| **NYC Taxi Data** | Trip records (~20GB/year) | [nyc.gov](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page) |
| **GitHub Archive** | GitHub events data | [gharchive.org](https://www.gharchive.org) |
| **Stack Overflow** | Annual data dump | [archive.org](https://archive.org/details/stackexchange) |
| **Google Public Datasets** | BigQuery public data | [cloud.google.com](https://cloud.google.com/bigquery/public-data) |
| **AWS Open Data** | Public datasets trên S3 | [registry.opendata.aws](https://registry.opendata.aws) |
| **Our World in Data** | Global statistics | [ourworldindata.org](https://ourworldindata.org) |
| **data.gov** | US government data | [data.gov](https://data.gov) |

### Chứng chỉ

| Chứng chỉ | Provider | Giá | Ưu tiên |
|---|---|---|---|
| **Google Cloud Professional Data Engineer** | Google | ~$200 | 🟡 Valuable |
| **AWS Data Engineer Associate** | Amazon | ~$150 | 🟡 Valuable |
| **Databricks Data Engineer Associate** | Databricks | ~$200 | 🟡 Hot trend |
| **Snowflake SnowPro Core** | Snowflake | ~$175 | 🟢 Nice to have |
| **Apache Kafka Developer** | Confluent | ~$150 | 🟢 Specialized |
| **dbt Analytics Engineering** | dbt Labs | Free | 🟢 Nice to have |

---

## 12. Productivity & Ghi chú

| Tool | Mục đích | Giá |
|---|---|---|
| **Notion** | Knowledge base, task management | Free |
| **Obsidian** | Markdown notes (local-first) | Free |
| **draw.io / Excalidraw** | Architecture diagrams | Free |
| **Mermaid** | Diagrams as code (trong Markdown) | Free |
| **Trello / Linear** | Project management | Free tier |
| **Slack** | Team communication | Free |

### Diagram Tools cho Data Architecture

| Tool | Best for | Link |
|---|---|---|
| **draw.io** | Architecture diagrams | [app.diagrams.net](https://app.diagrams.net) |
| **Excalidraw** | Hand-drawn style diagrams | [excalidraw.com](https://excalidraw.com) |
| **Mermaid** | Code-based diagrams | [mermaid.live](https://mermaid.live) |
| **Lucidchart** | Professional diagrams | [lucidchart.com](https://lucidchart.com) |
| **dbdiagram.io** | Database schema diagrams | [dbdiagram.io](https://dbdiagram.io) |
| **ERDPlus** | ER diagrams | [erdplus.com](https://erdplus.com) |

---

## 13. Tài nguyên miễn phí

### Newsletter & Blog

| Tên | Mô tả | Link |
|---|---|---|
| **Data Engineering Weekly** | Tin tức DE hàng tuần | [dataengineeringweekly.com](https://www.dataengineeringweekly.com) |
| **Seattle Data Guy Blog** | DE tutorials & insights | [seattledataguy.substack.com](https://seattledataguy.substack.com) |
| **Start Data Engineering** | Hands-on tutorials | [startdataengineering.com](https://www.startdataengineering.com) |
| **Data Engineering Things** | DE community newsletter | [dataengineeringthings.substack.com](https://dataengineeringthings.substack.com) |

### Community

| Platform | Mô tả |
|---|---|
| **r/dataengineering** | Reddit community (rất active) |
| **DataTalks.Club Slack** | DE community + free courses |
| **dbt Community Slack** | dbt users community |
| **Apache Airflow Slack** | Airflow support |
| **LinkedIn** | Follow DE influencers, post content |
| **Twitter/X** | DE community discussions |

### YouTube Channels

| Channel | Nội dung |
|---|---|
| **Zach Wilson** | DE bootcamp, career advice |
| **Seattle Data Guy** | DE concepts, tools, career |
| **Andreas Kretz** | DE fundamentals, platforms |
| **Darshil Parmar** | DE projects, tutorials |
| **Data with Zach** | DE interviews, tips |
| **TrendyTech** | Spark, Kafka, Hadoop tutorials |
| **Fireship** | Quick tech explanations |

---

## ⚡ Quick Setup Guide — Cài đặt ban đầu

### Bước 1: Cài đặt cơ bản

```bash
# Windows
1. Cài VS Code          → code.visualstudio.com
2. Cài WSL2 + Ubuntu    → wsl --install -d Ubuntu-22.04
3. Cài Docker Desktop   → docker.com
4. Cài Git              → git-scm.com
5. Cài Python 3.12      → python.org (hoặc trong WSL)

# Trong WSL Ubuntu
sudo apt update && sudo apt upgrade -y
sudo apt install python3 python3-pip python3-venv git curl wget jq
```

### Bước 2: Setup Python environment

```bash
# Tạo project directory
mkdir ~/de-learning && cd ~/de-learning

# Virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install core packages
pip install pandas numpy requests \
    psycopg2-binary sqlalchemy \
    pydantic python-dotenv \
    pytest ruff \
    jupyter notebook
```

### Bước 3: Setup Docker services

```bash
# Clone starter docker-compose
# Hoặc tạo docker-compose.yml với:
# - PostgreSQL
# - Redis
# - pgAdmin
docker compose up -d
```

### Bước 4: Setup Git

```bash
git config --global user.name "Your Name"
git config --global user.email "your@email.com"
git config --global init.defaultBranch main
```

---

> 💡 **Tip:** Bookmark file này và quay lại check mỗi khi cần cài tool mới cho phần đang học!
