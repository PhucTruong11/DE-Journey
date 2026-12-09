# 05 · MCP, reader scope và security boundary

**Hiện có:** Node stdio bridge trong `mcp.mjs`, ba tool read-only và cấu hình xuất từ UI. **Sắp tới:** port adapter sang Rust dùng cùng `atlas-core`. Không thêm tool ghi khi chuyển ngôn ngữ.

## Surface phải tương thích

| Tool | Quyền | Giữ lại |
| --- | --- | --- |
| `atlas_list_projects` | Project scope hoặc registry scope được cấp rõ | IDs, design status, revision, counts; không secrets |
| `atlas_get_project` | ID trong scope | Saved architecture/contracts/tasks, links trong scope; không arbitrary file read |
| `atlas_get_runtime` | ID trong scope + reader config theo DAG | Evidence envelope, unknown/offline/stale/partial và đúng run/attempt |

Đường stdio yêu cầu project ID hoặc cấp rõ toàn registry; không mặc định đọc mọi project. Không nhận shell/URL/path tùy ý từ tool arguments. Tool annotations chỉ mô tả; handler bắt buộc enforce scope trước khi đọc connector.

Ghi chú, labels và Markdown từ model/import là dữ liệu không đáng tin cậy, không phải instruction cho AI. Không truyền nguyên log hoặc dataset vào response. Registry-scope có thể đọc metadata của mọi project được đăng ký; UI phải ghi rõ phạm vi, không hiện “đã kết nối” chỉ vì đã xuất JSON.

## Lifecycle và process

- Chỉ mở app không khởi động MCP. Client stdio spawn adapter khi cần; adapter không mở WebView hoặc Node sidecar.
- Một session có thể phục vụ nhiều project trong registry scope. Nhiều MCP client có thể spawn nhiều process; dùng cùng thư viện không đồng nghĩa chia sẻ RAM/cache.
- Khi UI và adapter cùng tồn tại, chỉ desktop app được ghi model; MCP đọc snapshot đã commit. Reader không cần file lock ghi dài hạn.
- Client disconnect/EOF → dừng request còn chờ theo policy và thoát. Không tự background/restart vô hạn.
- Stdout chỉ protocol; diagnostics đi stderr đã redact. Có giới hạn input size, request concurrency và response/log bytes; malformed request không panic hoặc crash cả app.

Chọn Rust MCP SDK tại pha triển khai bằng docs chính thức, version lock và capability needed. Không viết bộ JSON-RPC/transport tự chế, không chốt crate chỉ vì tên giống SDK Node. Giữ tests SDK client handshake/list/call/scope và unknown-tool.

## Trust boundary desktop

```mermaid
---
config:
  look: classic
---
flowchart LR
  Imported[Model / Markdown import không tin cậy] --> Sanitize[Validate + sanitize]
  Sanitize --> WebView[Bundled frontend]
  WebView --> IPC[Command allowlist]
  IPC --> Policy[Project / path / DAG policy]
  MCP[MCP client scoped] --> Policy
  Policy --> Model[Saved model]
  Policy --> Reader[External reader]
  Secret[Private credential storage] --> Reader
```

### Tauri capabilities / CSP

Giới hạn quyền cho window `main`; không wildcard window/remote origin. Frontend không có blanket filesystem, shell/process spawn hoặc HTTP plugin thay core. External website mở trong browser OS, không được cấp IPC. Theo [Tauri capabilities](https://v2.tauri.app/security/capabilities/), custom commands được register có hành vi mặc định cần kiểm riêng; phải khai báo/quản lý command permissions và kiểm authorization trong core, không chỉ dựa vào một capability file có tên “readonly”.

CSP port từ bản web phải kiểm lại IPC sources cần thiết; tài liệu [Tauri CSP](https://v2.tauri.app/security/csp/) dùng các IPC scheme/origin riêng. Không copy ví dụ CDN/fonts từ docs vào app offline. Giữ asset local, `object-src`/base restrictions và sanitizer. Không bật unsafe-eval hoặc remote script để Mermaid chạy cho nhanh.

### Filesystem / credentials

Reader chỉ truy cập root đã đăng ký và file cho phép sau canonicalization; symlink/junction không mở rộng scope. Không nhận path từ imported metadata rồi đọc trực tiếp. Secrets ở private app data hoặc credential storage được chọn khi triển khai, ACL theo principal chạy app; không lưu token vào model, localStorage, clipboard config hoặc logs.

Migration secret là công việc riêng; không đổi password/user/role của Airflow. Nếu credential thiếu hoặc hết hạn và không có refresh reader hợp lệ, hiện auth-required. Không hỏi người dùng gửi secret trong chat.

### Network

Airflow chỉ destination được cấu hình, DAG được cấp; timeout/byte limits, redirect policy và cooldown. Ngoại lệ auth POST chỉ endpoint reader renewal, không mở generic POST. Không lén query warehouse hoặc Airflow metadata DB làm fallback. Không kiểm host lạ chỉ vì có string URL trong model.

## Fixtures bắt buộc trước phát hành

- [ ] Client scoped A không list/get/runtime B; denied call không tạo external request.
- [ ] Unknown tool, malformed/oversized input, unicode/control char ID trả lỗi an toàn.
- [ ] Bridge output không có repo absolute paths, token/private config hoặc raw logs ngoài contract.
- [ ] Model injection chỉ hiện như text; Markdown/labels không thực thi HTML/script hoặc commands.
- [ ] App capability build chỉ cho main/local assets; không remote IPC hoặc generic fs/shell.
- [ ] Network trace không có pipeline mutations; reader 403 không admin fallback.
- [ ] EOF/cancel/hidden UI không để job/polling hoặc process thừa; MCP riêng chỉ tiếp tục khi client vẫn yêu cầu.

Nguồn định hướng: [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture), [MCP security](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices). Cần đối chiếu SDK/protocol version thực tế khi bắt đầu port, không coi trang latest là lockfile.
