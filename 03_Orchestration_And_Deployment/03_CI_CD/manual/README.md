# CI/CD cho thay đổi hệ thống dữ liệu

**Vai trò:** kiểm tra và đưa thay đổi code/SQL/contracts/configuration qua các môi trường có kiểm soát. Khác orchestration hằng ngày: CI/CD quản lý thay đổi của pipeline; Airflow điều phối các runs của pipeline đã được triển khai.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Commit/change set + contracts + build inputs + deployment policy | Validate, build artifact, kiểm tra compatibility, promote và theo dõi kết quả | Versioned artifact/config, test evidence, deployment record và recovery plan |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Commit: code / SQL / contract"] --> V["Validate syntax + dependencies"]
    V --> T["Behavior + schema / metric checks"]
    T --> A["Versioned artifact"]
    A --> S["Staging validation"]
    S --> P["Promotion theo policy"]
    P --> D["Deploy + observe"]
    D --> R["Rollback code hoặc data recovery theo scope"]
```

## Một pipeline kiểm tra cần hiểu

| Boundary | Điều cần xác nhận |
| --- | --- |
| Code/SQL | Parse/compile được, dependencies hợp lệ, logic đáp ứng expected behavior |
| Contracts | Grain, types, key, metric/time policy thay đổi có tương thích consumers không? |
| Models/data | Không nhân số tiền, không đổi scope ngoài ý muốn; checks phản ánh business rules |
| Artifact | Có code/dependency/config version rõ; promote cùng artifact đã kiểm tra khi phù hợp |
| Environment | Tách dev/staging/production, quyền đúng mục đích, secrets không nằm trong repo/artifact |
| Promotion | Ai/điều kiện nào cho phép deploy; checks pass không tự đồng nghĩa được publish mọi dữ liệu |
| Recovery | Code rollback, schema change và data backfill cần hành động khác nhau |

Không phải thay đổi tài liệu hoặc nhãn nào cũng cần full data rebuild. Chọn validation theo tác động; thay metric, grain, JOIN hoặc schema cần evidence tương ứng trước khi phục vụ consumers.

## Case và cách dùng: đổi SQL tính net sales

Change sửa cách gắn refund về ngày đơn. CI xác nhận SQL/dependencies và số liệu mong đợi trên phạm vi đã biết; contract review xác nhận time policy thay đổi là chủ đích. Staging tính lại ngày bị ảnh hưởng và reconcile. Promotion triển khai logic version; dữ liệu lịch sử chỉ đổi sau backfill/gate phù hợp. Nếu lỗi, quay lại code cũ chưa tự trả dữ liệu đã ghi về trạng thái cũ.

## GitHub Actions nằm ở đâu?

[GitHub Actions workflows](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows) là một implementation CI/CD: events kích hoạt workflow, jobs chạy trên runners, steps chạy scripts/actions. Các concepts này dùng để hiện thực flow trên; không cần một nhánh học công cụ tách khỏi CI/CD architecture.

| Hệ thống | Trách nhiệm điển hình |
| --- | --- |
| GitHub Actions hoặc CI tương đương | Validate/build/deploy thay đổi theo commit/events |
| Airflow hoặc orchestrator tương đương | Điều phối scheduled/backfill data runs sau triển khai |
| Engine + model tooling | Thực thi SQL/transforms/tests theo logic version |
| Release controls | Chỉ công bố output đạt contract/gates cho consumer |

Workflow có lịch không tự thay toàn bộ orchestration khi dependencies/data intervals/recovery phức tạp. Đặc biệt, không tự cấp production credentials cho mọi code trong pull request chỉ để tiện chạy checks.

## Jenkins và GitHub Actions: cùng trách nhiệm, khác cách vận hành

Jenkins là automation server có Pipeline-as-code, thường được định nghĩa trong `Jenkinsfile` và thực thi công việc trên agents/nodes theo cấu hình.
Controller điều phối; agents thực hiện steps với quyền/runtime được cấp. Một Jenkins stage là bước của CI/CD, khác data layer Bronze/Silver/Gold hoặc Spark execution stage.
Nguồn: [Jenkins Pipeline](https://www.jenkins.io/doc/book/pipeline/).

| Trách nhiệm | GitHub Actions | Jenkins |
| --- | --- | --- |
| Định nghĩa workflow | Workflow YAML trong repository | Jenkinsfile/Pipeline definition |
| Trigger | Events, manual hoặc schedule theo workflow | SCM/webhook/manual/schedule theo job/config |
| Nơi chạy build/test | GitHub-hosted hoặc self-hosted runners | Agents/nodes do deployment quản lý |
| Artifact và promotion | Theo actions/scripts và workflow policy | Theo Pipeline steps/plugins và promotion policy |
| Vận hành nền tảng | Hosted control plane theo dịch vụ; tự quản runners nếu dùng | Team quản controller/agents/plugins, upgrades, backups và security |

GitHub Actions cũng hỗ trợ self-hosted runners trên hạ tầng riêng; không đồng nhất Actions với chỉ chạy trên cloud-hosted machines.
Jenkins không phải bước nâng cấp bắt buộc khi project lớn: chọn theo môi trường sẵn có, quyền truy cập, maintenance và release requirements.
Nguồn: [GitHub self-hosted runners](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Reviewed commit"] --> CI["Actions workflow hoặc Jenkins Pipeline"]
    CI --> R["Runner / agent: bounded checks"]
    R --> A["Versioned artifact + evidence"]
    A --> P["Promotion policy"] --> D["Deploy logic/config"]
    D --> O["Data orchestration theo scope đã cho phép"]
    O --> G["Reconcile + publish data release"]
```

Case đổi parser amount: checks chạy fixtures/contract; artifact giữ code/dependency versions; staging replay fixed raw input rồi so rejects/keys/totals.
Deployment code mới và backfill dữ liệu là hai tác động riêng. CI không tự được quyền trigger production backfill hoặc clear DAG chỉ vì code đã merge.
Rerun build phải biết artifact nào đã được publish; deploy/retry không tạo dữ liệu mới ngoài scope vô tình.

Credentials của controller/agent/runner cần quyền tối thiểu; không cho code không tin cậy từ pull request đọc warehouse writer secrets.
Agent isolation, plugin/dependency updates, controller backup và artifact retention là chi phí vận hành của Jenkins; self-hosted Actions runners cũng cần lifecycle/security phù hợp.
Không có Jenkinsfile/workflow deployment được tạo ở đây; các tên và flows là reference architecture.

Đối chiếu phần Jenkins/runner **08/12/2026**. Đọc tiếp [observability](../../../05_System_Design_And_Ops/03_Observability/manual/README.md) để theo dõi deployment và data-release outcomes.

## Dấu hiệu đã hiểu CI/CD

Bạn giải thích được một thay đổi metric đi từ review tới deployment và data publication ra sao; xác định artifact/version nào đã được kiểm tra, consumers nào bị ảnh hưởng và khôi phục code/dữ liệu bằng cách nào.

Nguồn chính thức: [GitHub Actions concepts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows), [dbt data tests](https://docs.getdbt.com/docs/build/data-tests). Đối chiếu ngày **26/10/2026**.

[Từ SQL phân tích đến phát hành chỉ số dùng chung](01_query_to_release.md) · [Điều phối và triển khai](../../README.md).
