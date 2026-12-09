# 01 · Rust core, desktop shell và IPC

**Trạng thái:** thiết kế triển khai, chưa có crate Rust. Đọc [chỉ mục](README.md) trước.

## Kiến trúc đích

```mermaid
---
config:
  look: classic
---
flowchart TB
  subgraph App[DE Atlas Desktop]
    View[Frontend vanilla JS / SVG / Markdown]
    Transport[Transport có tên nghiệp vụ]
    Shell[Tauri shell / window / IPC]
    Core[atlas-core / validation / policy]
    Store[Registry / preferences / bounded cache]
    View --> Transport --> Shell --> Core --> Store
  end
  Core --> Repo[Repo + dbt artifacts chỉ đọc]
  Core --> API[Airflow API theo DAG reader scope]
  Client[MCP client] --> Adapter[atlas-mcp stdio khi cần] --> Core
```

Một core process quản lý giao diện WebView; engine có thể dùng nhiều process hệ điều hành. Không tạo window hoặc worker process cho mỗi project. Theo [Tauri process model](https://v2.tauri.app/concept/process-model/), Rust core giữ state/logic, WebView render HTML/CSS/JS. Việc chọn cách tổ chức module dưới đây là thiết kế riêng của Atlas.

## Bố trí code dự kiến

```text
local-app/
  src/                         # frontend đang có
    transport.js               # adapter HTTP / Tauri
  rust/
    atlas-core/src/
      model.rs                 # types, validator, hierarchy, revision
      store.rs                 # model store, import/export
      repository.rs            # canonical path, bounded metadata scan
      discovery.rs             # manifest → proposal
      runtime/                 # auth reader, API, dbt evidence
      policy.rs                # project/DAG/path scope, read limits
      cache.rs                 # TTL, coalescing, cancellation
    atlas-mcp/src/main.rs       # adapter stdio, cùng core
  src-tauri/
    src/lib.rs                 # command handlers gọi core
    capabilities/              # quyền window main tối thiểu
    tauri.conf.json
```

Khởi đầu chỉ có một `atlas-core`, một desktop package; thêm binary MCP khi tới lát MCP. Không tách microservice hoặc crate cho từng công nghệ. Tên/đường dẫn trên là đề xuất để lần triển khai thống nhất một cấu trúc trước khi tạo file.

## Transport frontend

Các caller hiện rải ở `projects.js`, `runtime.js`, `map.js`, `workspace-tools.js`; cần đưa qua cùng một module gọi nghiệp vụ. Không giữ `/api/projects/...` trong component desktop.

| Method frontend đề xuất | Input cốt lõi | Output |
| --- | --- | --- |
| `listProjects()` | Không | Danh sách model đã lưu |
| `createProject(project)` | Model đã validate | Model mới / ID / revision |
| `updateProject(id, project, expectedRevision)` | Bản nháp + revision | Model đã lưu hoặc conflict |
| `removeProject(id, expectedRevision)` | ID + revision | Xóa model Atlas, không xóa repo |
| `refreshRepository(id, expectedRevision)` | ID có repo đã đăng ký | Snapshot mới + revision |
| `discoverProject(id)` | ID | Proposal, chưa ghi model |
| `readRuntime(id)` | ID | Runtime envelope có provenance |
| `getMcpConfiguration(id?)` | ID hoặc registry scope | Cấu hình client, không secret |
| `loadPreferences()` / `savePreferences(value)` | Preferences schema có giới hạn | Trạng thái đọc/theme/layout |

Tên command Rust ánh xạ trực tiếp bảng trên. HTTP adapter giữ web chạy trong quá trình chuyển; Tauri adapter dùng `invoke` ở một nơi. Không dùng một command tổng quát nhận URL, method HTTP, shell text hoặc filesystem path để thực thi tùy ý.

Nội dung học build thành asset nội bộ. Reader tải bundle content bằng đường dẫn phù hợp Tauri, không tự mở mọi file Markdown ngoài repo đã đóng gói. Browser export/import model gọi qua transport/file dialog có phạm vi, không phụ thuộc download URL localhost.

## Contract lỗi và stale response

Đề xuất lỗi JSON `{code, message, retryable}` với mã ổn định: `VALIDATION`, `NOT_FOUND`, `REVISION_CONFLICT`, `REPOSITORY_UNAVAILABLE`, `PERMISSION_DENIED`, `TIMEOUT`, `STORAGE_CORRUPT`, `CANCELLED`. Message không chứa secret hoặc raw response. Runtime unavailable là một envelope có trạng thái, không chuyển thành `success` rỗng.

Mọi request có generation/request ID phía UI. Khi đổi project hoặc đóng view, hủy subscription và bỏ response cũ. IPC có lỗi vẫn giữ bản nháp. Nếu transport không hủy được lệnh đã gửi thì bỏ kết quả khi đến muộn; core vẫn giới hạn thời gian và số request đang chạy.

## Shared state và concurrency

- Rust giữ registry handle, config reader, cache và semaphore trong application state; không khởi tạo client/cache trên từng lần render.
- Queue ghi model theo store; compare revision sau khi lấy lock, không trước lock. Reader thấy snapshot hoàn chỉnh.
- Scan/parse file không block UI thread. Không giữ mutex registry qua HTTP request hoặc manifest parse lâu.
- Khởi đầu tối đa 2 remote reads + 1 repo scan. Gộp request đồng thời cùng project/run/attempt; lỗi của một project không khóa project khác.
- UI chỉ truyền project ID cho connector. Core tự resolve config/path đã cấp, áp dụng cùng policy với MCP.

## Nghiệm thu

- [ ] Tất cả caller đã kiểm kê, không còn fetch localhost bị bỏ sót ở desktop.
- [ ] DTO round-trip JSON giữ snake/camel case đã công bố; frontend không tự đoán biến thể.
- [ ] Conflict/timeout/route change không ghi đè model hoặc hiển thị runtime project cũ.
- [ ] Không có shell/fs/network plugin rộng để frontend vượt core.
- [ ] Mở 20 project records không tạo 20 WebView/process connector.

Trước viết API cụ thể phải kiểm lại [calling Rust](https://v2.tauri.app/develop/calling-rust/), [state management](https://v2.tauri.app/develop/state-management/) và [capabilities](https://v2.tauri.app/security/capabilities/) theo phiên bản lock tại thời điểm port.
