# 03 · Repo discovery, Airflow và dbt evidence

**Phạm vi:** reader trong Atlas, không phải engine chạy pipeline. Giữ cùng policy cho desktop và MCP; xem [runtime baseline](../../RUNTIME.md).

## Ba nguồn dữ liệu không được nhập nhằng

| Nguồn | Chứng minh được | Không chứng minh được |
| --- | --- | --- |
| Model người dùng / template | Kiến trúc dự định, grain/contract, dependency khai báo | Tool đã cài, service online hay run pass |
| Snapshot / manifest repo | File tồn tại, cấu hình và dependency được quan sát lúc đọc | Dữ liệu mới, query đúng hoặc job đã chạy |
| Runtime API / artifact có tương quan | Run/task/attempt và checks trong phạm vi đã đọc | Mọi pipeline trong công ty healthy, metric đúng vô điều kiện |

Envelope giữ `projectId`, source, thời điểm quan sát, connection state, stale/partial/truncated, run ID, task ID, attempt/map index khi có. Không đặt badge success chung từ một snapshot code hoặc từ task xanh.

## Reader scope

Core nhận project ID và resolve config private: repo root, DAG ID, Airflow base URL, artifact mirror root và reader identity. Frontend/MCP không truyền URL, token hoặc absolute artifact path vào từng tool call.

- Allowlist host/port theo baseline local. Không follow redirect sang host khác, không cho đổi destination thông qua query/body từ client.
- Data endpoints Airflow chỉ GET. Nếu dùng reader credential refresh, ngoại lệ POST chỉ đúng auth endpoint đã cấu hình cho chính reader đó.
- 401/403 hiện rõ auth/permission error; không chuyển credential admin, query metadata DB hoặc tạo user/role.
- Airflow/Spark/Docker/warehouse là bên ngoài app. API offline không được biến thành hành động tự bật dịch vụ.

## Repo scan và discovery

Port `projects.mjs` + `discovery.mjs` bằng fixtures, không viết parser chạy Python/dbt hoặc đọc mọi file repo.

| Boundary hiện tại | Quy tắc cần giữ |
| --- | --- |
| Repo root | Absolute local directory dưới filesystem root; canonicalize, không UNC/root toàn drive |
| Snapshot | File metadata có giới hạn: tối đa 300 file, depth 5, 3000 entries; skip hidden/data/logs/venv/secrets và links không an toàn |
| Manifest | Đọc manifest có sẵn, giới hạn 16 MiB và tập resources; kiểm canonical path nằm trong repo, không chui qua junction tới hidden/secret roots |
| Projection | Chỉ trường cần cho diagram: name/type/safe file/schema/materialization/dependencies; không trả compiled SQL, raw metadata hoặc credentials |
| Fallback | Filename signals, không suy diễn dependency không có bằng chứng |
| Apply proposal | Preview trước; chỉ thêm lựa chọn + ancestor cần thiết, không ghi đè node/notes/layout đã authored |

Giới hạn chi tiết lấy từ code tại thời điểm port; nếu đổi phải ghi lý do và fixture mới. Repo lớn phải báo truncated và cho biết phạm vi, không lặng lẽ coi đã scan toàn bộ. Không dùng watchers mặc định; ban đầu refresh thủ công có cancellation.

## Run và task evidence

1. Đọc run theo thứ tự tạo của API như baseline, tối đa 5. Không gọi “mới nhất theo logical date” nếu request thực tế chỉ order theo run ID.
2. Đọc tasks của đúng DAG/run, tối đa phạm vi đã định. Phân biệt failed, upstream_failed, up_for_retry, skipped và success; missing không thành success.
3. Tìm artifact mirror theo mapping run cụ thể; verify run/task/attempt trước summarize. Mismatch phải unknown/unavailable, không lấy artifact của run trước để tô xanh.
4. Khi không có mirror hợp lệ, có thể summarize log task của đúng terminal attempt như baseline. Chỉ trả summary nhận diện được, không trả nguyên log.
5. dbt artifacts local không có run correlation nằm ở khu vực “local / chưa gắn run”; không dùng làm chất lượng của latest Airflow run.
6. Reconcile task success là bằng chứng task state, chưa phải báo cáo row counts/control totals hoặc atomic publication.

Data quality phải giữ invocation/check scope. Không đổi số tổng trong log `dbt build` thành số data tests vì tổng có thể gồm model/seed/snapshot. Freshness pass thuộc thời điểm check, không phải check mới tại thời điểm user mở app. Engine/adapter/version hoặc log format lạ → unknown thay vì đoán.

## Polling, cache và lifecycle

```mermaid
---
config:
  look: classic
---
stateDiagram-v2
  [*] --> Idle
  Idle --> Reading: view runtime đang hiển thị
  Reading --> Fresh: đọc thành công
  Fresh --> Reading: TTL hết + tới lượt poll
  Reading --> Backoff: offline / timeout
  Reading --> AuthRequired: auth hoặc permission error
  Backoff --> Reading: lịch retry có giới hạn
  Fresh --> Idle: đổi view / ẩn / minimize
  Backoff --> Idle: đổi view / ẩn / minimize
  AuthRequired --> Reading: kiểm tra thủ công / credential hợp lệ
```

Một scheduler dùng chung: mặc định 30 giây cho project đang xem, cache 10 giây theo baseline. Hidden/minimized không tạo poll mới; hủy việc không còn cần khi khả thi. Resume chỉ một refresh có kiểm soát, không replay các tick bị bỏ. Backoff offline tối đa đề xuất 5 phút; auth failures có cooldown, không spam token endpoint.

Cache key có project/config identity, DAG/run/task/attempt/map index và source fingerprint. Đổi config/token scope phải invalidate phù hợp; không reuse cache của project A cho B. Gộp request đang chạy; timeout/byte limits áp dụng cả khi Content-Length thiếu hoặc sai. Secret/token không nằm trong cache export/disk history.

## Fixture và acceptance

- [ ] So structured output Node/Rust cho successful run, offline, auth denied, partial task list, run chưa có và API trả sai DAG/run.
- [ ] Late response của project A không hiện vào B; hidden/resume không burst request.
- [ ] Mirror mismatch, wrong attempt, artifact/log quá lớn hoặc malformed không tạo pass.
- [ ] Path traversal, Windows separators, symlink/junction và hidden directories bị chặn; repo không bị sửa.
- [ ] Network spy chỉ thấy GET data + ngoại lệ auth cố định; không có trigger/clear/retry/unpause/build.
- [ ] Live test chỉ đọc khi endpoint đã sẵn; nếu offline ghi rõ fixture đã đạt, live chưa kiểm.

API/schema Airflow phải đối chiếu phiên bản platform thật khi port. Không nâng quyền hoặc đổi contract dựa trên một ví dụ docs không khớp deployment.
