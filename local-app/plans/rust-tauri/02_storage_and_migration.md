# 02 · Model store, preferences và migration

**Nguyên tắc:** migrate bản sao, một writer, giữ IDs/revision và có rollback. Không tự thay dữ liệu thật khi chỉ dựng shell.

## Inventory trước migration

| Nguồn hiện tại | Nội dung | Cách xử lý |
| --- | --- | --- |
| `.data/projects.json` | Model, revision, snapshot repo | Validate, backup, import nguyên IDs |
| Browser `de-atlas-state` | read IDs, theme, last document | Xuất rõ ràng từ browser origin cũ |
| Flow preferences trong `de-flow-model.js` | process/level/support, expanded IDs, positions | Đọc key/version thực tế từ code, giữ giới hạn parser |
| Runtime connections | Project → repo/DAG/API/artifact roots | Migration config riêng, không nhập vào model |
| Reader credentials/token | Secret phục vụ reader | Không nằm trong model export hay preferences |
| Assets content | Markdown index, SVG, Mermaid bundle | Rebuild/bundle; không coi dist là dữ liệu người dùng |

Browser origin cũ và Tauri origin không chia sẻ localStorage. Phải có bước xuất/nhập preferences tường minh; không báo migrate thành công chỉ vì projects xuất hiện. Tabs hồ sơ node hiện chỉ sống trong phiên; không cần tự biến thành history lâu dài.

## Schema model phải giữ

Project giữ `id`, `name`, `description`, `question`, `repositoryPath`, `repositoryUrl`, `status`, `nodes`, `edges`, `tasks`, `links`, `snapshot`, `revision`, `updatedAt`.

Node giữ `id`, `parentId`, `label`, `tech`, `stage`, `description`, `grain`, `key`, `time`, `loading`, `quality`, `evidence`, `x`, `y`, `status`. Edge giữ ID/endpoints/kind/label. Project links giữ ID/target/kind/label; đích chưa có vẫn import được và hiện cảnh báo. Checklist vẫn được lưu trong project dù tab Công việc đã bị bỏ.

Giới hạn baseline cần port từ validator thực tế:

- 100 project; 200 node, 500 cạnh, 200 checklist item, 100 project link mỗi project.
- ID chuỗi 1–80 ký tự theo regex hiện tại; không đổi ID thành integer hoặc tự tạo lại khi import migration.
- Parent phải tồn tại, không có hierarchy cycle; edge endpoint hợp lệ; tọa độ project hữu hạn trong 0–10000.
- Contract/text limits, URL HTTPS không credential, evidence path tương đối và secret exclusions giữ đúng validator Node. Không mở rộng schema ngầm chỉ để fixture qua.
- Bỏ trường không biết hay từ chối phải theo compatibility contract rõ ràng. Không silent-drop field tương lai rồi save lại mất dữ liệu: file có schema version mới hơn phải fail closed.

## Lưu trữ đích

Dùng app data directory do Tauri resolve, không hardcode drive hoặc ghi vào thư mục cài đặt. Layout dự kiến:

```text
app-data/
  models/projects.json
  settings/preferences.json
  settings/runtime-connections.json
  private/                     # reader secrets, ACL hạn chế
  migrations/<migration-id>/   # ledger + backup có giới hạn
  cache/                       # xóa được, không phải model
  logs/                        # rotate, không token
```

MCP phải được cấp đúng registry path hoặc profile, không đoán theo cwd. Model portable export bỏ snapshot/private config nhưng giữ authored IDs/hierarchy/tasks/links. Import thông thường tạo project mới theo UX hiện tại; **migration** là đường riêng giữ ID, không dùng create-project loop.

## Ghi nguyên tử trên Windows

1. Nhận expected revision, lock writer và reload phiên bản hiện tại.
2. Nếu revision lệch: trả conflict; giữ draft UI và file hiện tại.
3. Validate model mới, serialize sang temporary file cùng directory/volume; tạo file mới với quyền phù hợp.
4. Flush file theo mức durability đã chọn; dùng thao tác replace thực sự hỗ trợ Windows khi target đã tồn tại. Không giả định mọi `rename` đều overwrite; không xóa file đích trước khi replace.
5. Chỉ sau replace thành công mới trả revision/updatedAt mới. Lỗi disk full/ACL/sharing violation giữ file cũ; không retry vô hạn.
6. Startup nhận biết temp dư sau crash; giữ model hợp lệ, không import temp tùy tiện. Recovery có hướng dẫn, không reset store thành rỗng khi parse lỗi.

Atomic visibility và crash durability là hai yêu cầu khác nhau. Cần fixture Windows thật cho replace-existing, file lock và crash boundary; chọn primitive/crate sau khi đọc docs chính thức của phiên bản định dùng. Không gọi đây là bảo đảm mất điện an toàn nếu chưa kiểm/thiết kế durability tương ứng.

## Quy trình migration lặp lại được

```mermaid
---
config:
  look: classic
---
flowchart LR
  Source[Backup nguồn + preferences export] --> Validate[Parse / schema / references]
  Validate --> Stage[Staging directory riêng]
  Stage --> Compare[So IDs / values / counts / links]
  Compare --> Commit[Commit marker + switch store]
  Commit --> Verify[Reopen + export parity]
```

Ledger gồm migration version, source hash, destination, thời điểm, trạng thái và hash output; không chứa secrets. Chạy lại cùng migration không tạo project trùng. Model chuyển trạng thái chỉ khi toàn bộ kiểm tra thành công; không ghi nửa registry.

Khi source repo tạm offline, giữ model/path để hiện unavailable; không xóa liên kết. Chỉ thao tác scan mới cần root truy cập được. Secret migration dùng file private có ACL hoặc credential storage phù hợp khi đã triển khai; token expiry không được báo lỗi migration model.

## Rollback và gate

Đóng app Rust trước khi restore hoặc mở web writer. Web cũ và desktop không cùng ghi một file. Sao lưu trạng thái desktop mới trước rollback để tránh mất chỉnh sửa sau cutover; export portable nếu cần đối chiếu thủ công. Không chép ngược model version mới vào app cũ chưa hiểu schema.

- [ ] Fixtures legacy/default/corrupt/future-version được xử lý đúng.
- [ ] IDs, hierarchy, contracts, links, checklist, layout và tiến độ đọc không đổi ngoài migration đã công bố.
- [ ] Hai save cùng revision chỉ một save thắng; lỗi replace không làm mất file cũ.
- [ ] Migration lần hai không tạo trùng; crash staging có thể tiếp tục/rollback.
- [ ] Secrets không xuất hiện trong exported JSON, content bundle hay logs.

Tham khảo khi triển khai: [Tauri app paths](https://docs.rs/tauri/latest/tauri/path/struct.PathResolver.html), [Rust filesystem](https://doc.rust-lang.org/std/fs/index.html). Version và primitive Windows cụ thể chưa chốt trong tài liệu này.
