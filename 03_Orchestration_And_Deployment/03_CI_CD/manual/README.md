# CI/CD cho thay đổi hệ thống dữ liệu

**Vai trò:** kiểm tra và đưa thay đổi code/SQL/contracts/configuration qua các môi trường có kiểm soát. Khác orchestration hằng ngày: CI/CD quản lý thay đổi của pipeline; Airflow điều phối các runs của pipeline đã được triển khai.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Commit/change set + contracts + build inputs + deployment policy | Validate, build artifact, kiểm tra compatibility, promote và theo dõi kết quả | Versioned artifact/config, test evidence, deployment record và recovery plan |

```mermaid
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

## Khi nào đã hiểu?

Bạn giải thích được một thay đổi metric đi từ review tới deployment và data publication ra sao; xác định artifact/version nào đã được kiểm tra, consumers nào bị ảnh hưởng và khôi phục code/dữ liệu bằng cách nào.

Nguồn chính thức: [GitHub Actions concepts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows), [dbt data tests](https://docs.getdbt.com/docs/build/data-tests). Đối chiếu ngày **26/10/2026**.
