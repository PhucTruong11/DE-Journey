# System design và vận hành DE

- [Chọn kiến trúc và tính tải](manual/03_design_review.md) theo quy mô, SLO, bảo mật và chi phí.
- [Đối chiếu từng công nghệ](manual/04_stack_decisions.md) theo input, output, lỗi và cách kiểm chứng.
- [Architecture concepts](manual/README.md): data/control plane, input/output, contracts, state, recovery, publish, security và cost.
- [Các flow tham chiếu](manual/01_reference_architectures.md): API/file → warehouse ELT; events/files → Databricks lakehouse.
- [Metadata, quality và operations](../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md): nguồn gốc, owner, coverage, lineage, freshness và failure paths xuyên suốt.
- [Nhánh mở rộng và thứ tự học](manual/02_extensions_and_learning_order.md): prerequisites, local pattern và các lựa chọn lake/stream/feature/governance/ops.
- [Great Expectations / data quality](01_Data_Quality/manual/README.md): expectations, validation evidence và gate theo impact.
- [OpenLineage + DataHub](02_Lineage_And_Catalog/manual/README.md): job/run/dataset events, ownership, discovery và impact analysis.
- [Loki + Grafana / observability](03_Observability/manual/README.md): collectors/logs, metrics backends, dashboards và incident correlation.
- [CI/CD + Jenkins](../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md): so các implementation của cùng change-delivery flow.
- [Looker / semantic serving](04_BI_And_Semantics/manual/README.md): LookML, Explore, grain/joins, measures và cache theo publication.

Case là ví dụ để hiểu thiết kế và trade-offs. Không mở rộng thành giáo trình Agile, app development, AI coding hoặc MLOps khi mục tiêu hiện tại là kiến trúc DE.

Quality, lineage và observability là trách nhiệm xuyên suốt, không đợi cuối pipeline mới thêm. Bổ sung nhóm công nghệ **08/12/2026**; tên tool mô tả lựa chọn kiến trúc, không chứng minh một stack đã triển khai hoặc cần cài tất cả để học.
