# Kế hoạch chuyển DE Atlas sang Rust + Tauri

**Ngày lập:** 09/12/2026.

**Trạng thái:** kế hoạch cho đợt triển khai sau khi hoàn thiện web UI.

**Đích:** app desktop cá nhân trên Windows, quản lý flow, kiến trúc và bằng chứng vận hành của nhiều data project.

File này là đầu vào cho lần triển khai tiếp theo. Việc tạo kế hoạch chưa yêu cầu cài toolchain, port backend, đổi dữ liệu hoặc bật service.

Cập nhật web: đã có Architecture Studio, Vận hành và MCP stdio Node chỉ đọc ([MCP.md](MCP.md)). Khi port Rust cần giữ scope tools, dữ liệu model và các fixtures này; Node bridge hiện tại không phải backend desktop hoàn chỉnh.

Bộ kế hoạch chi tiết để thực thi: [plans/rust-tauri/README.md](plans/rust-tauri/README.md). Ưu tiên backlog mới khi thứ tự pha bên dưới khác: desktop preview có thể có trước MCP Rust, nhưng release hoàn chỉnh không cần Node phải đạt cả MCP parity. Tab Công việc xuyên project đã bỏ; checklist trong hồ sơ/schema được bảo toàn. Flow dùng mã kết nối ngắn và danh sách đầy đủ thay nhãn dài chồng nhau.

## 1. Các quyết định đã chốt

- Một cửa sổ/WebView chính; project, flow, thư viện và runtime là các view bên trong. Không tạo process/WebView riêng cho mỗi project. WebView2 vẫn có các process engine riêng; “một WebView” không có nghĩa toàn app chỉ có một process hệ điều hành.
- Giữ HTML/CSS/JavaScript/SVG hiện tại; Rust core nhận registry, model store, đọc repo, discovery và connector Airflow/dbt.
- Bản desktop hoàn chỉnh không cần Node server/sidecar thường trực. Node/npm có thể còn dùng lúc build frontend, không phải dependency runtime của người dùng.
- Chỉ render phần diagram cần cho góc nhìn hiện tại; cache metadata có giới hạn, giới hạn concurrency, polling có backoff và dừng khi app bị ẩn/minimize.
- Logs/history/cache đều có giới hạn dung lượng và vòng đời. MCP dùng chung logic core, adapter chỉ khởi động khi client cần.
- Airflow, Spark, Docker, warehouse và các pipeline là hệ thống bên ngoài. App không đóng gói hoặc tự khởi động chúng.
- Connector vận hành tiếp tục **chỉ đọc**. Quản lý model trong Atlas không đồng nghĩa được quyền điều khiển pipeline.

## 2. Điều kiện bắt đầu

- [ ] Người dùng yêu cầu triển khai Rust + Tauri sau khi chốt web UI.
- [ ] Kiểm tra lại AGENTS.md, code, schema, dependencies, runbook và tài liệu chính thức theo phiên bản định dùng.
- [ ] Ghi baseline tính năng, dữ liệu và tài nguyên của bản web lúc đó.
- [ ] Sao lưu model và xuất dữ liệu browser trước khi đổi nơi lưu/origin.
- [ ] Chốt tập fixture và các thao tác tuyệt đối không được gọi trong connector chỉ đọc.

Checkpoint hiện tại để tham khảo: vanilla JS, SVG, Markdown/Mermaid tải khi cần; 61 tests đạt. Flow local đã kiểm tra bung 522 node ETL và 724 node ELT. Các số này là bằng chứng tại thời điểm lập kế hoạch; phải đếm/đo lại từ bản UI cuối cùng.

## 3. UI phải được giữ khi chuyển app

- Flow DE có ETL/ELT, mức local/scale và bước chính/bổ trợ.
- Nhấp tech để bung/thu con **ngay trên canvas chung**, giữ cha và các tech khác; không trở lại cách mở một canvas trống chỉ chứa con.
- Tổng quan hiển thị cấu trúc gọn; Chi tiết bung toàn bộ phân hệ/concept theo flow được chọn.
- Phân biệt đường cha–con với data/control/metadata edges. Thu nhánh vẫn giữ được các quan hệ thông qua ancestor đang thấy.
- Kéo node, pan, zoom, Vừa ngang, tìm/định vị tech, keyboard và list view; ẩn scrollbar nhưng giữ khả năng cuộn.
- Tổng quan nhiều project, workflow links, inspector contract, checklist, sync preview, export/import và runtime evidence.
- Hồ sơ node mở bằng nhấp đúp/Enter, các tab Canvas + node đang mở và Tổng quan/Nội dung/Kết nối/Bằng chứng; giữ cơ chế phân biệt single/double click và draft guard khi rời project. Tổng quan quản lý project dùng số liệu model thật.
- Dark/light, tiếng Việt, tài liệu và nguồn chạy local sau khi build.

Nếu dùng viewport culling/virtualization: cây logic vẫn bung hết trong chế độ Chi tiết; chỉ giảm DOM/SVG ngoài màn hình. Tìm kiếm, định vị, keyboard/list view và export vẫn phải truy cập được mọi node. Không đổi yêu cầu “bung hết” thành giới hạn số node âm thầm.

## 4. Kiến trúc đích

```mermaid
---
config:
  look: classic
---
flowchart TB
  subgraph Desktop["App desktop — một cửa sổ chính"]
    UI["UI web hiện tại\nFlow / Projects / Knowledge / Runtime"]
    IPC["Tauri commands + events có phạm vi"]
    CORE["Rust core dùng chung\nvalidation / registry / policy / scheduling"]
    STORE["Model + preferences + bounded cache"]
    UI --> IPC --> CORE
    CORE --> STORE
  end
  REPO["Repo / dbt artifacts\nđọc có giới hạn"]
  AIRFLOW["Airflow API\nidentity + DAG scope chỉ đọc"]
  CLIENT["AI / MCP client"]
  MCP["MCP adapter stdio\nchạy khi cần"]
  CORE --> REPO
  CORE --> AIRFLOW
  CLIENT --> MCP --> CORE
```

MCP và UI dùng cùng thư viện core/policy; UI không đi qua LLM hoặc MCP cho mỗi lần refresh. Adapter stdio có thể là executable riêng khi được client gọi, nhưng không tạo một adapter/process cho từng project.

### Ranh giới module dự kiến

| Phần | Trách nhiệm | Baseline cần đối chiếu |
| --- | --- | --- |
| Desktop shell | Window lifecycle, IPC, permissions, app data directory | UI/build hiện tại |
| Registry/model | Validate graph, hierarchy, project links, revision, lưu nguyên tử | `projects.mjs` |
| Repo discovery | Snapshot metadata, manifest projection, sync proposals | `projects.mjs`, `discovery.mjs` |
| Runtime readers | Airflow run/tasks, dbt evidence, cache/offline/auth/stale | `runtime.mjs`, `RUNTIME.md` |
| Content | Index Markdown/SVG, search, reader assets | `model.mjs`, `build.mjs`, `topics.mjs` |
| Frontend transport | Gọi Rust thay local HTTP, giữ hành vi UI | `src/projects.js`, `src/runtime.js`, `src/map.js` |
| MCP adapter | Expose tập đọc đã định nghĩa qua core | `RUST_AND_MCP.md` |

Đây là ranh giới trách nhiệm; chưa bắt buộc tách mỗi hàng thành crate/service. Bắt đầu với ít module/process nhất đủ dùng.

## 5. Dữ liệu và tương thích

### Model project

- [ ] Giữ project/node/edge/task IDs, `parentId`, links giữa project và các contract/evidence paths.
- [ ] Giữ revision conflict, validation/cycle/path/size limits và atomic writes; file hỏng phải báo lỗi, không ghi đè thành store rỗng.
- [ ] Phân biệt model người dùng, snapshot repo, discovery proposal và runtime observation.
- [ ] Sync tiếp tục preview → chọn → thêm vào draft → lưu tường minh; không ghi đè node/ghi chú cũ hoặc khôi phục quan hệ đã xóa khi thêm nhánh khác.
- [ ] Migration có schema version và mốc import; chạy lại không nhân đôi project hoặc mất liên kết.

### Browser state sang desktop

Tiến độ đọc/theme, flow preferences, layout và expanded nodes đang thuộc browser origin. Tauri dùng vùng storage/origin khác nên không được giả định sẽ tự mang sang.

- [ ] Bổ sung export/import state rõ ràng từ web trước khi chuyển.
- [ ] Kiểm tra các key đang dùng, gồm `de-atlas-state` và `de-atlas-flow-v2`, rồi map sang desktop store có phiên bản.
- [ ] Không quét hoặc sao chép profile browser tùy tiện để lấy state.
- [ ] Giữ JSON export/import độc lập với app, phục vụ sao lưu và rollback.

### Nơi lưu

Giữ JSON cho model nhỏ ở đợt port đầu, lưu trong app data directory. Chỉ thêm SQLite khi history/query/concurrency thực tế cần; không đồng thời đổi toàn bộ UI, backend và database trong một bước.

Secrets có migration riêng và sự lựa chọn vị trí lưu rõ ràng; không đưa vào model export, frontend bundle, logs hoặc Git. Bản Node cũ và desktop không cùng ghi một store. Nếu MCP cần đọc model khi app ghi, dùng cơ chế đọc snapshot/locking phù hợp để luôn thấy phiên bản hoàn chỉnh.

## 6. Giới hạn tài nguyên dự kiến

Các mức dưới đây là **mặc định đề xuất**, cần điều chỉnh bằng baseline thật; chưa phải số đo hay cam kết hiệu năng.

| Tài nguyên | Chính sách ban đầu |
| --- | --- |
| Window/WebView | Một window chính; không mở window cho từng project |
| Polling | Một scheduler dùng chung; mặc định 30 giây cho project đang xem, không poll tất cả project ngầm |
| Hidden/minimized | Không lập poll mới; hủy request không còn cần khi khả thi; bật lại refresh có kiểm soát |
| Offline/auth errors | Backoff tăng dần, tối đa 5 phút; auth error không retry dồn dập |
| Concurrent reads | Khởi đầu tối đa 2 remote reads và 1 repo scan; timeout, cancellation và request coalescing |
| Memory cache | Key theo project/source/run/attempt, TTL, số entry và byte budget; đề xuất tối đa 32 MiB |
| Disk cache | Đề xuất tối đa 100 MiB, TTL 7 ngày, evict oldest; cache xóa được mà không mất model |
| App logs | Rotate tổng tối đa 10 MiB; redact secrets; không dump dataset/raw payload hoặc nguyên log task |
| Run summaries | Nếu triển khai history: tối đa 100 run/project, giữ tối đa 30 ngày; tránh lưu lặp log/artifacts lớn |
| Repo scan | Giữ bounded paths/depth/entries/bytes của baseline; scan thủ công trước, watcher chỉ thêm nếu cần và có debounce |
| Diagram | Render theo viewport/nhánh, tránh animation liên tục; không recompute toàn graph mỗi pointer event |

Model project, checklist và tài liệu gốc không thuộc cache eviction. Nút “xóa cache” phải giữ nguyên chúng.

## 7. Quyền và connector chỉ đọc

- Tauri capabilities chỉ expose các command cần dùng; không cấp shell/exec/file/network toàn cục cho frontend.
- Scope theo repo root, project ID, artifact roots, endpoint và DAG ID; kiểm canonical path, symlink/junction, hidden/secret files, payload size và redirects.
- Không nhúng nội dung repo không tin cậy thành HTML/code có quyền native. Giữ sanitization và CSP; secrets ở core.
- Airflow dùng principal đọc đã cấu hình; không fallback owner/admin khi bị từ chối. Quyền thực do service/database role enforce.
- Pipeline operations dùng GET. Chỉ giữ ngoại lệ authentication token renewal nếu backend xác thực yêu cầu; ngoại lệ này không mở quyền trigger pipeline.
- Không trigger/clear/retry/unpause/backfill/build dbt, sửa warehouse hoặc bật/tắt Docker qua các read commands.
- Runtime evidence giữ `checkedAt`, nguồn, run ID, task/attempt, artifact generation time và stale/unknown/auth labels. Code/manifest/DAG xanh không tự chứng minh freshness/quality.
- Các thao tác điều khiển nếu có yêu cầu sau này là phạm vi riêng, không gộp vào migration chỉ đọc này.

## 8. Các pha triển khai

### P0 — Chốt web và baseline

- [ ] Chốt UI/UX và lập danh sách tính năng cần parity.
- [ ] Chạy checks hiện có, chụp fixture/output cho model, discovery và runtime reader.
- [ ] Đo baseline cùng workload ở mục 9; sao lưu dữ liệu và browser state.

**Qua pha khi:** có bộ fixture, baseline và backup kiểm tra đọc lại được.

### P1 — Tauri shell, giữ UI

- [ ] Xác minh toolchain Windows, Tauri/Rust/WebView2 và lock phiên bản lúc triển khai.
- [ ] Đóng gói frontend assets trong một window, chạy nội dung local không cần CDN.
- [ ] Thêm transport boundary nhỏ cho web HTTP và desktop IPC; không viết lại graph/reader.
- [ ] Chạy UI với fixture để kiểm drag, inline expansion, overview/detail, keyboard, dialogs và theme.

**Qua pha khi:** app shell mở được UI và tương tác chính; chưa coi migration backend hoàn tất.

### P2 — Port registry, model và persistence

- [ ] Port validation/store/revision/atomic-write và các lỗi bảo vệ dữ liệu.
- [ ] Kiểm parity bằng cùng fixture Node/Rust, gồm corrupt file và stale revision.
- [ ] Import bản sao dữ liệu và browser state, xác minh IDs/links/contracts/layout.

**Qua pha khi:** CRUD và round-trip export/import trên bản sao không mất dữ liệu, retry migration không tạo trùng.

### P3 — Port repo snapshot và discovery

- [ ] Port bounded metadata scan và safe manifest projection.
- [ ] Giữ provenance, thời điểm, warnings/truncation và preview-only semantics.
- [ ] Kiểm paths Windows, junction/symlink, secret exclusions và Windows-style dbt paths.

**Qua pha khi:** proposal tương đương fixture baseline, không chạy code và không đổi source repo/model khi chỉ đọc.

### P4 — Port runtime readers

- [ ] Port DAG-scoped Airflow reads, dbt artifacts/log evidence và auth renewal policy.
- [ ] Thêm scheduler/cache/cancellation/backoff/lifecycle dùng chung.
- [ ] Kiểm offline/403/auth expiry/stale/partial evidence, run/attempt mismatch và retry outcomes.
- [ ] Chỉ kiểm live bằng quyền đọc sẵn có nếu service đang chạy; không tự bật service để đạt parity.

**Qua pha khi:** UI không báo pass từ evidence thiếu/sai run; trace xác nhận không có pipeline mutation.

### P5 — Release, benchmark và cutover

- [ ] Build release; kiểm sản phẩm không cần Node sidecar/server thường trực.
- [ ] Đo theo mục 9, sửa bottleneck có bằng chứng; kiểm giới hạn logs/cache/history.
- [ ] Test installer, WebView2 prerequisite, upgrade và app data path trên môi trường đại diện.
- [ ] Cutover từ bản sao đã xác minh; giữ backup và bản Node để rollback, tránh hai writer chung store.

**Qua pha khi:** parity đạt, tài nguyên có số đo, không có regression làm mất dữ liệu/quyền chỉ đọc.

### P6 — MCP on demand

- [ ] Chốt MCP client, transport và tập tool đọc tối thiểu.
- [ ] Adapter dùng chung core/policy, không nhân đôi connector và không cần chạy khi chỉ mở UI.
- [ ] Kiểm scope, malformed requests, redaction, lifecycle và consistency khi app đang lưu model.

**Qua pha khi:** client đọc đúng project/evidence; không có tool write/trigger ngầm. P6 có thể triển khai sau bản desktop đầu tiên.

## 9. Đo RAM, CPU và dung lượng

So cùng dữ liệu, mức bung graph, runtime polling và trạng thái service bên ngoài. Tách cold/warm start; ghi máy, OS, WebView2 version và release build. Lặp ít nhất 3 lần cho workload ngắn, ghi median/range; dùng một phiên idle/hidden đủ dài để phát hiện polling hoặc leak.

| Kịch bản | Nội dung cần đo |
| --- | --- |
| Startup / idle | Thời gian usable, RAM toàn process tree, CPU idle trong 5 phút |
| Diagram | Tổng quan, bung hết ETL/ELT, pan/zoom/drag, đổi project; phản hồi/frame và peak RAM |
| Content | Search, reader, Mermaid tải lần đầu và đọc lại |
| Discovery | Manifest trong giới hạn; duration, CPU/I/O, cancellation; không scan dữ liệu |
| Runtime | Một project, nhiều project đã đăng ký, API offline/auth lỗi; request count và backoff |
| Hidden / resume | Ẩn 5 phút rồi mở lại: không phát poll mới lúc ẩn, không burst request khi resume |
| Storage | Installer/executable/assets, WebView dependency, cache/logs/history/model sau cùng workload |
| Stability | Mở/đóng view lặp lại, đọc/sync lặp, app restart; tài nguyên không tăng không giới hạn |

So Node **cộng browser renderer tương ứng** với Rust core **cộng WebView processes**; không so riêng Node process với toàn desktop. Ghi rõ shared-memory accounting, working set/private bytes và cách tính, tránh cộng shared pages như bộ nhớ riêng.

Tách dung lượng toolchain/build cache của máy phát triển khỏi dung lượng bản app phát hành. Khi chốt baseline, ghi ngưỡng chấp nhận RAM/CPU/startup/interaction tại đây trước khi cutover; không tự đặt số MB từ benchmark marketing.

## 10. Tiêu chí hoàn thành và rollback

- [ ] UI parity đạt, gồm inline expansion và Chi tiết bung đủ node logic.
- [ ] Bảo toàn model/links/contracts/browser state đã chọn chuyển; conflict/corrupt-store checks đạt.
- [ ] Không có Node runtime thường trực; không có worker/monitor process riêng cho từng project.
- [ ] Read-only scope và failure/stale/provenance semantics được kiểm bằng fixture và request traces.
- [ ] Polling/retention/concurrency có giới hạn thực và đã kiểm khi hidden/offline.
- [ ] Có báo cáo benchmark cùng workload và các dependency chưa kiểm được ghi rõ.
- [ ] Có release artifact, hướng dẫn chạy/sao lưu/import và đường rollback đã thử trên bản sao.

Nếu rollback: dừng writer desktop, phục hồi bản sao đúng schema hoặc export tương thích sang Node, xác minh counts/IDs/links/revisions rồi mới dùng lại. Không mở bản Node cũ trên store đã đổi schema mà chưa kiểm tương thích.

## 11. Chỉ dẫn cho lần triển khai tiếp theo

> Đọc kế hoạch này và AGENTS.md, kiểm tra trạng thái code/dữ liệu/toolchain thực tế. Bắt đầu từ P0, thực hiện từng pha có kiểm chứng. Giữ web UI, dữ liệu người dùng và connector chỉ đọc. Không tự bật Airflow/Docker/warehouse, trigger pipeline hoặc cài stack data để chứng minh app chạy. Không đánh dấu hoàn tất chỉ vì Tauri window đã mở được.

## Tài liệu liên quan

- [Web app và dữ liệu hiện tại](README.md)
- [Runtime contract](RUNTIME.md)
- [Lý do chọn Tauri và hướng MCP](RUST_AND_MCP.md)
- [Tauri process model](https://v2.tauri.app/concept/process-model/)
- [Tauri capabilities](https://v2.tauri.app/security/capabilities/)
- [WebView2 performance](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/performance)
- [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture)

Đối chiếu lại phiên bản/API chính thức ở lần bắt đầu triển khai. Đây là kế hoạch, chưa phải app Rust hoặc bằng chứng tiết kiệm tài nguyên.
