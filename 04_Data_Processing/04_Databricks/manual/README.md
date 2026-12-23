# Databricks · platform kết hợp compute, tables và governance

Databricks là platform; Spark là một compute engine, Delta Lake là công nghệ table/storage layer, còn Unity Catalog là governance layer. Cần phân biệt các vai trò trước khi đọc sơ đồ. [Databricks components](https://docs.databricks.com/aws/en/getting-started/concepts).

## Vai trò và input/output

| Mục | Cần hiểu |
| --- | --- |
| Input | Files, source records/events hoặc tables, cùng quyền truy cập và business contracts |
| Output | Governed tables/views/marts, SQL serving, jobs và metadata vận hành |
| Trách nhiệm | Cung cấp môi trường để ingestion, transformation, SQL analytics và governance phối hợp |
| Case phù hợp | Team cần lakehouse platform, nhiều workloads/owners, tables và quản trị tập trung |
| Điều không tự giải quyết | Question, grain, metric, source completeness và logic business |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["API / DB / cloud files / events"] --> I["Ingestion / jobs"]
    I --> B["Bronze: raw tables"]
    B --> C["Compute: clean / standardize"] --> V["Silver: valid detailed tables"]
    V --> M["SQL / model transforms"] --> G["Gold: business marts"]
    G --> Q["SQL serving / BI consumers"]
    U["Unity Catalog: access, metadata, lineage"] -.-> B
    U -.-> V
    U -.-> G
    O["Workflow orchestration / runs"] -.-> I
    O -.-> C
    O -.-> M
```

Bronze/Silver/Gold là phân lớp logic theo độ hoàn thiện, không phải ba clusters. Raw lakehouse không bắt buộc phải có đủ ba lớp trong mọi workload. [Medallion architecture](https://docs.databricks.com/aws/en/lakehouse/medallion).

## Những phần cần học

| Thành phần | Cách dùng / quyết định |
| --- | --- |
| Workspace và identities | Môi trường làm việc; người, nhóm, service identity và quyền của job |
| Compute | Nơi thực thi SQL/Python/Spark workloads; chọn loại phù hợp tác vụ và cost |
| Delta Lake | Parquet data files cùng transaction log; table state khác một thư mục Parquet tự do |
| Unity Catalog | Namespace, permissions, metadata/lineage; managed/external assets có ownership/lifecycle khác nhau |
| Ingestion | Nhận files/records theo source contract; file discovery khác source CDC |
| Jobs/pipelines | Dependencies, runtime, retries và deployment; không thay logic modeling |
| SQL serving | Consumer query marts với grants/freshness/metric definition rõ |

Delta Lake xây trên Parquet và transaction log; không đồng nghĩa Parquet, Spark hay Databricks. [Delta Lake in Databricks](https://docs.databricks.com/aws/en/delta/). Unity Catalog quản trị objects và lineage/access theo khả năng của nền tảng; [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) không phải nơi mọi payload phải đi xuyên qua.

## Cách dùng trong case nhiều nguồn bán hàng

1. Chốt focus question, source contracts, metric và line/order/day grain.
2. Thiết kế catalog/schema, nơi giữ raw và các quyền writer/reader.
3. Ingest source files/records vào raw/Bronze với metadata và retention policy.
4. Compute chuẩn hóa types/status/time/key thành Silver; giữ lỗi hoặc chặn release theo contract.
5. SQL/model transformations dựng facts/dimensions và Gold marts; tests/reconcile trước serving.
6. Workflow quản lý dependencies/retry; quan sát freshness, lineage, costs và release status.

Khi đổi metric refund attribution, cần sửa model/mart/tests và business metadata; một cluster mạnh hơn không giải quyết định nghĩa sai. Khi ingest Kafka, cần thêm event-time/dedup/checkpoint/sink semantics, không chỉ nối connector.

## Phạm vi học

Đủ hiểu một flow ingestion → tables → compute → model → serving và governance của nó. ML notebooks, model serving, mọi cloud product, platform administration nâng cao không thuộc trục DE hiện tại.

Đọc tiếp: [Lakeflow, Unity Catalog, Delta và publication trong một project](01_platform_flow_and_publication.md). Phần này bổ sung cách phân biệt job với pipeline, file ingestion với CDC và bằng chứng thiết kế với trạng thái chạy.

Đọc kèm: [Spark](../../02_Spark/manual/README.md), [dbt](../../01_dbt/manual/README.md), [file formats](../../../02_Data_Storage/01_Data_Formats/manual/README.md), [lakehouse](../../../02_Data_Storage/04_Data_Lakehouse/manual/README.md).

Nguồn đối chiếu **26/10/2026**: các link chính thức trong bài. Tên sản phẩm, compute modes và integrations có thể thay đổi theo cloud/workspace/runtime; không suy ra một bộ version tương thích từ sơ đồ.
