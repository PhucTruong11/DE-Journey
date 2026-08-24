# 🔍 So Sánh: Data Analyst vs Data Engineer

> **Mục đích**: Tổng hợp kiến thức giống & khác nhau giữa hai vai trò, giúp bạn hiểu rõ overlap để tận dụng khi intern **Data Analyst** và chuẩn bị nền tảng vững chắc cho con đường **Data Engineer** sau này.

---

## 📋 Tổng Quan Vai Trò

| Tiêu Chí | Data Analyst (DA) 📊 | Data Engineer (DE) ⚙️ |
| :--- | :--- | :--- |
| **Mô tả ngắn** | Phân tích dữ liệu, tìm insight, hỗ trợ ra quyết định kinh doanh. | Xây dựng & vận hành hệ thống pipeline, hạ tầng dữ liệu. |
| **Đối tượng phục vụ** | Business team, Product Manager, Stakeholders. | Data Analyst, Data Scientist, ML Engineer. |
| **Output chính** | Dashboard, báo cáo, phân tích ad-hoc, recommendations. | Data pipeline, Data Warehouse, ETL/ELT system, data infrastructure. |
| **Tư duy chủ đạo** | **"Dữ liệu này nói gì?"** — tư duy phân tích, kể chuyện bằng data. | **"Dữ liệu này đi từ đâu đến đâu?"** — tư duy hệ thống, kiến trúc. |
| **Mức lương intern (VN)** | 3–8 triệu/tháng | 5–12 triệu/tháng |
| **Độ khó tuyển intern** | ⭐⭐ Dễ hơn, nhiều vị trí hơn | ⭐⭐⭐⭐ Ít vị trí, yêu cầu cao hơn |

---

## ✅ TECH SKILLS GIỐNG NHAU (Overlap)

Đây là phần **cực kỳ quan trọng** — những skill này bạn học 1 lần, dùng cho cả 2 vai trò:

### 1. 🐍 Python

| Kỹ năng | DA cần | DE cần | Ghi chú |
| :--- | :---: | :---: | :--- |
| Kiểu dữ liệu, biến, hàm | ✅ | ✅ | Nền tảng bắt buộc |
| List, Dict, Set, Tuple | ✅ | ✅ | Xử lý dữ liệu hàng ngày |
| List/Dict Comprehension | ✅ | ✅ | Viết code Pythonic |
| Xử lý File (CSV, JSON, Excel) | ✅ | ✅ | DA đọc data, DE build pipeline đọc/ghi |
| Error Handling (try/except) | ✅ | ✅ | DA xử lý data lỗi, DE xử lý lỗi pipeline |
| OOP cơ bản (class, kế thừa) | ⚠️ Biết là tốt | ✅ | DE cần nhiều hơn để structure code |
| Virtual Environment (venv) | ✅ | ✅ | Quản lý dependencies |

### 2. 🗄️ SQL

| Kỹ năng | DA cần | DE cần | Ghi chú |
| :--- | :---: | :---: | :--- |
| SELECT, WHERE, ORDER BY | ✅ | ✅ | Cơ bản nhất |
| JOIN (INNER, LEFT, RIGHT, FULL) | ✅ | ✅ | Kết hợp bảng — **cực kỳ quan trọng** |
| GROUP BY, HAVING, Aggregate | ✅ | ✅ | Tổng hợp dữ liệu |
| Subquery & CTE | ✅ | ✅ | Query phức tạp |
| Window Functions | ✅ | ✅ | DA dùng cho phân tích, DE dùng cho transform |
| CASE WHEN | ✅ | ✅ | Logic điều kiện trong query |
| CREATE TABLE, INSERT, UPDATE | ⚠️ Ít dùng | ✅ | DE quản lý schema nhiều hơn |
| Indexing, Query Optimization | ⚠️ Biết là tốt | ✅ | DE chịu trách nhiệm performance |
| DDL/DML nâng cao | ❌ Ít cần | ✅ | DE thiết kế & maintain database |

### 3. 📊 Pandas / Data Manipulation

| Kỹ năng | DA cần | DE cần | Ghi chú |
| :--- | :---: | :---: | :--- |
| DataFrame cơ bản | ✅ | ✅ | Làm việc với data dạng bảng |
| Filtering, Sorting | ✅ | ✅ | Lọc và sắp xếp dữ liệu |
| GroupBy, Aggregation | ✅ | ✅ | Tổng hợp số liệu |
| Merge/Join DataFrames | ✅ | ✅ | Kết hợp nhiều nguồn data |
| Xử lý Missing Data | ✅ | ✅ | Cleaning data |
| Pivot Tables | ✅ | ⚠️ Ít dùng | DA dùng nhiều cho báo cáo |
| Apply/Lambda | ✅ | ✅ | Transform dữ liệu |

### 4. 🔧 Git & Version Control

| Kỹ năng | DA cần | DE cần | Ghi chú |
| :--- | :---: | :---: | :--- |
| git add, commit, push, pull | ✅ | ✅ | Workflow cơ bản |
| Branch, Merge | ✅ | ✅ | Làm việc nhóm |
| Pull Request / Code Review | ⚠️ Biết là tốt | ✅ | DE cần CI/CD chặt chẽ hơn |

### 5. 📁 Data Formats

| Format | DA cần | DE cần | Ghi chú |
| :--- | :---: | :---: | :--- |
| CSV | ✅ | ✅ | Phổ biến nhất |
| JSON | ✅ | ✅ | API data, config |
| Excel (.xlsx) | ✅ | ⚠️ Ít dùng | DA hay nhận data từ business team |
| Parquet | ⚠️ Biết là tốt | ✅ | DE dùng cho Big Data, columnar format |
| Avro | ❌ | ✅ | DE dùng cho Kafka streaming |

---

## ❌ TECH SKILLS KHÁC NHAU

### 🟢 DA cần nhưng DE KHÔNG cần (hoặc ít cần)

| Kỹ năng | Mô tả | Công cụ/Thư viện |
| :--- | :--- | :--- |
| **Data Visualization** | Tạo biểu đồ, dashboard trực quan | Matplotlib, Seaborn, Plotly |
| **BI Tools** | Kéo thả tạo dashboard cho business | Power BI, Tableau, Looker, Google Data Studio |
| **Statistics cơ bản** | Mean, median, standard deviation, correlation, hypothesis testing | scipy.stats, numpy |
| **A/B Testing** | Phân tích kết quả thí nghiệm | scipy, statsmodels |
| **Excel nâng cao** | Pivot Table, VLOOKUP, Power Query | Microsoft Excel / Google Sheets |
| **Storytelling with Data** | Trình bày insight cho non-tech stakeholders | Slide, báo cáo |
| **EDA (Exploratory Data Analysis)** | Khám phá dữ liệu, tìm pattern | Pandas Profiling, Sweetviz |
| **Business Acumen** | Hiểu domain kinh doanh, KPIs, metrics | — |

### 🔵 DE cần nhưng DA KHÔNG cần

| Kỹ năng | Mô tả | Công cụ/Thư viện |
| :--- | :--- | :--- |
| **ETL/ELT Pipeline** | Xây dựng luồng dữ liệu tự động | Apache Airflow, Luigi, Prefect, dbt |
| **Data Warehouse Design** | Thiết kế schema Star/Snowflake | BigQuery, Redshift, Snowflake |
| **Docker & Containerization** | Đóng gói ứng dụng | Docker, Docker Compose |
| **Cloud Computing** | Triển khai trên cloud | AWS (S3, Lambda, Glue), GCP (BigQuery, Dataflow) |
| **Big Data Processing** | Xử lý dữ liệu lớn phân tán | Apache Spark (PySpark), Hadoop |
| **Stream Processing** | Xử lý data real-time | Apache Kafka, Flink, Kinesis |
| **Data Lakehouse** | Kiến trúc dữ liệu hiện đại | Delta Lake, Apache Iceberg |
| **Linux & CLI** | Quản trị hệ thống, scripting | Bash, Shell scripting |
| **Networking cơ bản** | Hiểu TCP/IP, DNS, API | — |
| **CI/CD** | Tự động hoá deploy pipeline | GitHub Actions, Jenkins, ArgoCD |
| **Infrastructure as Code** | Quản lý hạ tầng bằng code | Terraform, Pulumi |
| **Kubernetes** | Orchestration container | K8s |
| **Data Modeling nâng cao** | Dimensional modeling, SCD, Data Vault | — |
| **Monitoring & Observability** | Giám sát pipeline & hệ thống | Prometheus, Grafana, Datadog |

---

## 🎯 Bảng Tổng Hợp Nhanh: Overlap vs. Riêng Biệt

```
         ┌─────────────────────────────────────────────────┐
         │              TECH SKILLS MAP                     │
         │                                                  │
         │   DA Only          OVERLAP           DE Only     │
         │                                                  │
         │  Visualization   ★ Python ★      ETL/Airflow     │
         │  BI Tools        ★ SQL ★         Spark/PySpark   │
         │  Statistics      ★ Pandas ★      Kafka           │
         │  A/B Testing     ★ Git ★         Docker          │
         │  Excel Pro       ★ CSV/JSON ★    Cloud (AWS/GCP) │
         │  EDA             ★ API basics ★  Data Warehouse  │
         │  Storytelling    ★ Logic/        Linux/CLI       │
         │  Business KPI      Problem       Terraform       │
         │                    Solving ★     Kubernetes      │
         │                                  CI/CD           │
         │                                  Delta Lake      │
         └─────────────────────────────────────────────────┘

          ← Dễ vào Intern →   ← Nền tảng →   ← Mục tiêu →
```

---

## 🛤️ Lộ Trình Gợi Ý: DA Intern → Data Engineer

Vì khả năng cao bạn sẽ intern DA trước, đây là chiến lược **tận dụng thời gian intern DA** để chuẩn bị cho DE:

### Phase 1: Trước khi Intern DA (1–2 tháng)
> Focus: Nắm vững overlap skills

- [ ] **Python cơ bản → nâng cao** (kiểu dữ liệu, hàm, OOP, file I/O)
- [ ] **SQL từ cơ bản → Window Functions** (đây là skill quan trọng nhất cho DA)
- [ ] **Pandas** (đọc/ghi data, cleaning, aggregation, merge)
- [ ] **Git cơ bản** (add, commit, push, branch)
- [ ] **1 BI Tool** (Power BI hoặc Tableau — chọn 1 thôi)
- [ ] **Matplotlib / Seaborn** cơ bản (vẽ biểu đồ)

### Phase 2: Trong khi Intern DA (3–6 tháng)
> Focus: Excel tại DA skills + bắt đầu chạm DE skills

**Tại công ty (DA skills):**
- [ ] Viết SQL query phức tạp hàng ngày → **luyện SQL sẽ rất nhanh**
- [ ] Tạo dashboard, báo cáo → hiểu business domain
- [ ] Làm EDA, data cleaning → hiểu data quality issues
- [ ] Tham gia meeting với stakeholders → hiểu communication skills

**Sau giờ làm (DE skills nền tảng):**
- [ ] Học **Linux & CLI** cơ bản
- [ ] Học **Docker** cơ bản (1–2 tuần là đủ basic)
- [ ] Tìm hiểu **Data Warehouse concepts** (Star Schema, Snowflake Schema)
- [ ] Chạy thử **Airflow** trên Docker (tutorial project nhỏ)

### Phase 3: Sau Intern DA (3–6 tháng)
> Focus: Chuyển đổi sang DE

- [ ] Xây dựng **ETL pipeline** hoàn chỉnh (Python + Airflow + PostgreSQL)
- [ ] Học **Cloud computing** cơ bản (AWS Free Tier hoặc GCP)
- [ ] Tìm hiểu **Spark/PySpark** cơ bản
- [ ] Build **portfolio projects** cho DE
- [ ] Apply vị trí **Junior Data Engineer**

---

## 💡 Tips Quan Trọng Khi Intern DA

### ✅ Nên Làm

1. **Hỏi DE team trong công ty** cách họ xây dựng pipeline — học trực tiếp từ người đi trước
2. **Viết SQL thật nhiều** — đây là skill chung quan trọng nhất
3. **Chú ý cách data flow** trong công ty: data từ đâu → qua đâu → đến dashboard → bạn đang nhìn thấy bức tranh DE
4. **Automate công việc lặp lại** bằng Python script — đây chính là tư duy DE
5. **Document mọi thứ** — thói quen tốt cho cả DA và DE

### ❌ Không Nên

1. Đừng coi thường intern DA — **SQL và Python foundation cực kỳ quan trọng** cho DE
2. Đừng vội nhảy sang học Spark/Kafka khi chưa vững SQL + Python
3. Đừng bỏ qua soft skills (communication, presentation) — DA giúp bạn build skill này

---

## 📊 So Sánh Ngày Làm Việc Điển Hình

### 🟢 Một ngày của DA Intern

```
09:00  Check email, nhận yêu cầu phân tích từ PM/Business
09:30  Viết SQL query để pull data cần thiết
10:30  Cleaning data bằng Python/Pandas hoặc Excel
11:30  Tạo visualization, xây dashboard
13:30  Phân tích data, tìm insight, viết báo cáo
15:00  Họp với stakeholders, trình bày findings
16:00  Ad-hoc analysis theo yêu cầu đột xuất
17:00  Update dashboard, chuẩn bị data cho ngày mai
```

### 🔵 Một ngày của DE

```
09:00  Check monitoring dashboard — pipeline nào fail đêm qua?
09:30  Debug & fix failed pipeline (đọc log, tìm root cause)
10:30  Code feature mới cho ETL pipeline (Python + Airflow)
11:30  Code review cho teammate
13:30  Design schema mới cho Data Warehouse
15:00  Họp với DA/DS team — họ cần data gì? format nào?
16:00  Deploy pipeline lên staging, test
17:00  Write documentation, update monitoring alerts
```

---

## 🤖 AI Thay Đổi Cuộc Chơi — Nhưng KHÔNG Thay Thế Được Gì?

### AI Đã Hỗ Trợ Tốt Những Gì

Thực tế năm 2025–2026, AI (ChatGPT, Copilot, Gemini, Claude...) đã làm rất tốt các tác vụ **routine** của data dev:

| Tác vụ | AI làm tốt? | Ghi chú |
| :--- | :---: | :--- |
| Viết SQL query cơ bản → trung bình | ✅ Rất tốt | SELECT, JOIN, GROUP BY, Window Functions — AI viết nhanh và đúng |
| Viết Python script xử lý data | ✅ Rất tốt | Pandas, cleaning, transform — AI code nhanh hơn người |
| Tạo chart / visualization | ✅ Tốt | Matplotlib, Plotly — AI generate code chart chuẩn |
| Giải thích code, debug lỗi | ✅ Rất tốt | Đọc traceback, tìm bug nhanh |
| Viết documentation | ✅ Tốt | Docstring, README, comment |
| Tạo regex, parse data | ✅ Tốt | Pattern matching phức tạp |
| Viết Airflow DAG cơ bản | ⚠️ Khá tốt | Template DAG ổn, nhưng logic phức tạp thì sai |
| Viết Dockerfile | ⚠️ Khá tốt | Config cơ bản ổn |

> [!WARNING]
> **Vấn đề**: Nếu AI làm được hết những thứ trên, thì **chỉ biết viết SQL + Python cơ bản sẽ KHÔNG CÒN đủ** để tạo giá trị. Bạn phải biết nhiều hơn thế.

### ⚡ Điểm Đứt Gãy — Nơi AI KHÔNG Thể Thay Thế Con Người

**"Điểm đứt gãy"** (breakpoints) là những vấn đề xảy ra trong bài toán thực tế mà AI không tự xử lý được vì nó cần **context thực tế, kinh nghiệm vận hành, và tư duy hệ thống**:

#### 🟢 Với Data Analyst

| Điểm đứt gãy | Tại sao AI không xử lý được? |
| :--- | :--- |
| **Data bẩn theo cách không lường trước** | File Excel từ team Sales có format khác nhau mỗi tháng, cột bị đổi tên, data nhập tay sai chính tả — AI không biết context business để biết "Hà Nội" = "HN" = "Ha Noi" |
| **Hiểu business context** | AI không biết KPI nào quan trọng nhất Q3 này, không biết sếp muốn nhìn metric nào, không biết campaign marketing nào đang chạy |
| **Đặt đúng câu hỏi** | AI trả lời câu hỏi rất giỏi, nhưng **đặt câu hỏi đúng** (biết hỏi gì từ data) là skill con người |
| **Xử lý stakeholder** | PM hỏi "revenue giảm tại sao?" — cần hiểu context kinh doanh, product, market để trả lời đúng, không phải chỉ nhìn số |
| **Data không nhất quán giữa các source** | Database nói revenue 10 tỷ, Excel báo cáo tay nói 9.5 tỷ — AI không biết cái nào đúng, cần điều tra thực tế |

#### 🔵 Với Data Engineer

| Điểm đứt gãy | Tại sao AI không xử lý được? |
| :--- | :--- |
| **Pipeline fail lúc 3h sáng** | AI không monitor được hệ thống 24/7, không biết disk đầy, network timeout, hay API source thay đổi schema bất ngờ |
| **Data drift / Schema change** | Source system đột nhiên thêm/xóa cột, đổi format date — pipeline vỡ, cần con người investigate và fix |
| **Scale bottleneck** | Spark job từ 1M rows lên 100M rows bất ngờ OOM — cần hiểu partition strategy, memory tuning, shuffle optimization |
| **Xử lý data trùng lặp (deduplication)** | Logic dedup phụ thuộc vào business rules phức tạp: "order nào là thật, order nào là test?" — AI không biết |
| **Cross-system dependencies** | Pipeline A phụ thuộc Pipeline B phụ thuộc API C — khi C thay đổi, cần hiểu toàn bộ dependency graph |
| **Security & Compliance** | PII data cần mask, GDPR compliance — sai một chỗ là vi phạm pháp luật |
| **Cost optimization** | BigQuery query scan 10TB data tốn $50/query — cần partition, clustering strategy mà AI không hiểu cost model |
| **Incident response** | Data Warehouse trả kết quả sai → DA báo cáo sai → business quyết định sai → cần rollback, investigate root cause, post-mortem |

### 🧠 Skills Trở Nên QUAN TRỌNG HƠN Trong Thời Đại AI

Khi AI xử lý tốt phần "tay chân" (viết code, query), thì những skill sau trở thành **differentiator**:

```
┌─────────────────────────────────────────────────────────────┐
│           SKILLS CÓ GIÁ TRỊ CAO TRONG THỜI ĐẠI AI          │
│                                                              │
│  🔺 HIGH VALUE (AI không thay thế được)                      │
│  ├─ System Design & Architecture thinking                    │
│  ├─ Debugging hệ thống phân tán (distributed systems)       │
│  ├─ Đặt câu hỏi đúng từ data (critical thinking)           │
│  ├─ Business domain expertise                                │
│  ├─ Incident response & root cause analysis                  │
│  ├─ Communication với stakeholders                           │
│  ├─ Cost optimization & trade-off decisions                  │
│  └─ Security, compliance, data governance                    │
│                                                              │
│  🔻 LOW VALUE (AI đã làm tốt — cần biết nhưng không đủ)     │
│  ├─ Viết SQL query cơ bản                                    │
│  ├─ Viết Python script đơn giản                              │
│  ├─ Tạo chart / visualization cơ bản                         │
│  ├─ Viết documentation                                       │
│  └─ Boilerplate code (DAG, Dockerfile, config)               │
│                                                              │
│  ⚡ MULTIPLIER (Biết dùng AI hiệu quả)                      │
│  ├─ Prompt engineering cho data tasks                         │
│  ├─ AI-assisted debugging & code review                      │
│  ├─ Dùng AI để prototype nhanh, rồi refine                   │
│  └─ Biết khi nào KHÔNG nên tin AI (hallucination detection)  │
└─────────────────────────────────────────────────────────────┘
```

### 💬 Vậy Intern DA Trong Thời Đại AI — Có Còn Giá Trị Không?

**Câu trả lời: CÓ, và thậm chí giá trị hơn nếu biết dùng AI đúng cách.**

| Kịch bản | DA không dùng AI | DA biết dùng AI |
| :--- | :--- | :--- |
| Viết SQL query | 30 phút | 5 phút (AI viết, bạn review & chỉnh) |
| Cleaning data | 2 giờ | 30 phút (AI script + bạn validate) |
| Tạo dashboard | 1 ngày | 3 giờ (AI prototype + bạn polish) |
| **Thời gian còn lại** | Hết ngày | **Dành để phân tích sâu, tìm insight, giải quyết đứt gãy** |

> [!TIP]
> **Chiến lược thông minh**: Dùng AI để **tăng tốc phần routine** (viết code, query, chart) → dành thời gian cho phần **AI không làm được** (hiểu business, xử lý edge cases, communicate insight) → đó mới là giá trị thực sự của bạn.

> [!IMPORTANT]
> **Mindset quan trọng nhất**: Đừng nghĩ "AI sẽ thay thế mình" → hãy nghĩ **"Mình + AI sẽ làm được gấp 5 lần một mình"**. Người giỏi dùng AI sẽ thay thế người không biết dùng AI, chứ AI không thay thế được người giỏi xử lý đứt gãy.

---

## 🎯 Kết Luận

| | Data Analyst | Data Engineer |
| :--- | :--- | :--- |
| **Entry barrier** | Thấp hơn, nhiều cơ hội intern | Cao hơn, ít vị trí intern |
| **Skills nền tảng** | SQL + Python + Visualization | SQL + Python + System Design |
| **Overlap** | ~50–60% skills chung (SQL, Python, Pandas, Git) | |
| **Chuyển đổi DA → DE** | ✅ **Rất khả thi** — nhiều DE bắt đầu từ DA | |
| **Chiến lược** | Intern DA → master SQL & Python → học thêm DE tools → chuyển DE | |

> [!TIP]
> **Con đường DA → DE là một trong những lộ trình phổ biến nhất trong ngành Data**. Rất nhiều Senior DE hiện tại đều bắt đầu từ vị trí Analyst. Intern DA không phải bước lùi — đó là bước đệm rất tốt!

> [!IMPORTANT]
> **Ưu tiên số 1 ngay bây giờ**: Nắm vững **SQL** (đến Window Functions) và **Python** (đến Pandas). Hai thứ này chiếm 70% công việc hàng ngày của DA và là nền tảng không thể thiếu cho DE.
