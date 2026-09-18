# 🤖 MLOps & GenAI/LLMOps Pipelines

> Level: **Expert** | Prerequisites: Spark, Airflow, Docker, Cloud

---

## 📌 Data Engineer trong thế giới ML/AI

Data Engineer không xây mô hình — nhưng **xây hạ tầng dữ liệu cho AI**:
- Feature pipelines (tính toán features cho ML models)
- Training data pipelines (chuẩn bị data cho model training)
- Inference data pipelines (phục vụ predictions real-time)
- **RAG pipelines** (Retrieval-Augmented Generation cho LLMs)

---

## 1. Feature Store

### Vấn đề không có Feature Store

```
Vấn đề Training-Serving Skew:
- Training: feature tính theo logic A
- Serving (production): tính lại theo logic B
→ Model dự đoán tệ dù accuracy trên test set cao

Vấn đề Duplication:
- Team A tính "user_avg_purchase_7d"
- Team B tính "avg_purchase_last_week" → cùng feature, tính 2 lần
```

### Feature Store Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Feature Store                     │
│                                                     │
│  ┌─────────────┐         ┌─────────────────────┐   │
│  │  Offline    │         │  Online             │   │
│  │  Store      │         │  Store              │   │
│  │  (S3/DWH)   │←──sync──│  (Redis/DynamoDB)   │   │
│  │             │         │                     │   │
│  │ Historical  │         │ Low-latency serving │   │
│  │ features    │         │ for real-time inf.  │   │
│  └──────┬──────┘         └──────────┬──────────┘   │
│         │                           │               │
└─────────┼───────────────────────────┼───────────────┘
          │                           │
    Model Training               Online Inference
    (batch, accurate)            (real-time, fast)
```

### Feast — Open Source Feature Store

```python
# feature_repo/features.py
from feast import Entity, FeatureView, Field, FileSource
from feast.types import Float64, Int64

# Define entity
user = Entity(name="user_id", description="User ID")

# Define feature source
user_stats_source = FileSource(
    path="s3://feature-store/user_stats.parquet",
    timestamp_field="event_timestamp",
)

# Define feature view
user_stats_fv = FeatureView(
    name="user_stats",
    entities=[user],
    ttl=timedelta(days=1),
    schema=[
        Field(name="purchase_count_7d", dtype=Int64),
        Field(name="avg_purchase_amount", dtype=Float64),
        Field(name="days_since_last_purchase", dtype=Int64),
    ],
    source=user_stats_source,
)
```

```bash
# Materialize features
feast materialize-incremental $(date -u +"%Y-%m-%dT%H:%M:%S")

# Retrieve features for training
training_df = store.get_historical_features(
    entity_df=entity_df,
    features=["user_stats:purchase_count_7d", "user_stats:avg_purchase_amount"]
).to_df()
```

---

## 2. Data Versioning

### DVC (Data Version Control)

Git cho data và models:

```bash
# Init DVC (cần git repo)
dvc init

# Track large files với DVC thay vì Git
dvc add data/raw/sales_2024.parquet
git add data/raw/sales_2024.parquet.dvc .gitignore
git commit -m "Add sales 2024 dataset"

# Push data lên remote storage (S3, GCS, Azure Blob)
dvc remote add -d myremote s3://my-bucket/dvc-storage
dvc push

# Trên máy khác:
git clone <repo>
dvc pull  # Download data tương ứng với code version

# Checkout data version cũ
git checkout v1.0
dvc checkout
```

### LakeFS — Git for Data Lakes

```yaml
# LakeFS cho phép branch/merge/rollback trên data lake
# Giống Git nhưng cho S3-compatible storage

# Tạo branch cho data experiment
lakectl branch create lakefs://repo/experiment-feature-x \
  --source lakefs://repo/main

# Commit data changes
lakectl commit lakefs://repo/experiment-feature-x \
  --message "Add user behavior features"

# Merge nếu experiment thành công
lakectl merge lakefs://repo/experiment-feature-x \
  lakefs://repo/main

# Rollback nếu bad data
lakectl revert lakefs://repo/main --parent 1
```

---

## 3. Vector Databases & RAG Pipelines

### RAG (Retrieval-Augmented Generation) Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     RAG Pipeline                            │
│                                                             │
│  Documents/Data ──→ Chunking ──→ Embedding Model           │
│                                        │                    │
│                              ┌─────────▼──────────┐        │
│                              │   Vector Database   │        │
│                              │  (Pinecone/Milvus/  │        │
│                              │   pgvector/Qdrant)  │        │
│                              └─────────┬──────────┘        │
│                                        │                    │
│  User Query ──→ Embed ──→ Semantic Search ──→ Top-K chunks  │
│                                        │                    │
│                              LLM (GPT/Gemini) + Context     │
│                                        │                    │
│                                    Answer                   │
└─────────────────────────────────────────────────────────────┘
```

### Data Pipeline cho RAG

```python
# 1. Extract & Chunk documents
from langchain.text_splitter import RecursiveCharacterTextSplitter

def chunk_documents(documents: list[str]) -> list[str]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,  # Overlap để tránh mất context ở boundary
    )
    return splitter.split_text("\n\n".join(documents))

# 2. Generate embeddings
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")
embeddings = model.encode(chunks, batch_size=32, show_progress_bar=True)

# 3. Upsert vào Vector DB (pgvector example)
import psycopg2

conn = psycopg2.connect("postgresql://user:pass@host/db")
cur = conn.cursor()
cur.execute("CREATE EXTENSION IF NOT EXISTS vector")
cur.execute("""
    CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        content TEXT,
        embedding vector(384),
        metadata JSONB
    )
""")
# Bulk insert
for chunk, emb, meta in zip(chunks, embeddings, metadata):
    cur.execute(
        "INSERT INTO documents (content, embedding, metadata) VALUES (%s, %s, %s)",
        (chunk, emb.tolist(), meta)
    )
conn.commit()

# 4. Semantic search
def search(query: str, top_k: int = 5):
    query_emb = model.encode(query).tolist()
    cur.execute("""
        SELECT content, metadata, 1 - (embedding <=> %s::vector) AS similarity
        FROM documents
        ORDER BY embedding <=> %s::vector
        LIMIT %s
    """, (query_emb, query_emb, top_k))
    return cur.fetchall()
```

### Các Vector DBs phổ biến

| DB | Hosting | Đặc điểm | Best for |
|---|---|---|---
| **pgvector** | Self-hosted | PostgreSQL extension | Đã có PG, không muốn thêm infra |
| **Pinecone** | Managed | Serverless, scale tốt | Production, không muốn manage |
| **Milvus** | Self/Cloud | Hiệu năng cao, nhiều index types | Scale lớn, customization |
| **Qdrant** | Self/Cloud | Fast, filtering tốt | Hybrid search (vector + filter) |
| **Chroma** | Self-hosted | Developer-friendly | Prototype, local dev |

---

## 4. Xử lý Unstructured Data cho LLMs

### Pipeline xử lý PDF/HTML/Video

```python
# Unstructured.io — extract text từ nhiều loại file
from unstructured.partition.auto import partition

# PDF
elements = partition("report.pdf")

# HTML
elements = partition("https://example.com/page")

# Và nhiều loại khác: DOCX, PPTX, XLSX, images (OCR), video (transcription)

# Airflow DAG cho unstructured pipeline
from airflow import DAG
from airflow.operators.python import PythonOperator

def process_documents(**context):
    # 1. Download raw files từ S3
    # 2. Extract text với unstructured
    # 3. Chunk
    # 4. Embed
    # 5. Upsert vào vector DB
    pass

with DAG("unstructured_rag_pipeline", schedule_interval="@daily") as dag:
    process = PythonOperator(
        task_id="process_documents",
        python_callable=process_documents
    )
```

---

## ✅ Checklist

- [ ] Hiểu Training-Serving Skew và tại sao Feature Store giải quyết nó
- [ ] Setup Feast Feature Store cơ bản
- [ ] Sử dụng DVC để version data
- [ ] Vẽ được sơ đồ RAG pipeline
- [ ] Implement embedding + vector search với pgvector
- [ ] So sánh được các Vector DB (trade-offs)
- [ ] Hiểu cách LLMOps khác với MLOps truyền thống
