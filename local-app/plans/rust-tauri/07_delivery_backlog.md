# 07 · Backlog triển khai theo lát và điều kiện hoàn tất

**Đây là kế hoạch, chưa phải quyền tự triển khai Rust trong lượt sửa UI hiện tại.** Khi người dùng yêu cầu port, bắt đầu L0, giữ baseline mới và không bỏ bước vì đã có tài liệu này.

## L0 — Inventory, fixtures và baseline

**Chạm tới:** AGENTS.md, `package*.json`, các source/tests hiện có, runbook, bộ plan này.

- [ ] Đếm tài liệu/topic, model/node/edge, versions và tests tại thời điểm bắt đầu; lưu revision/hash bản sao để so sau migration.
- [ ] Kiểm kê tất cả fetch caller, browser storage keys, file export, dialog, runtime subscriptions và app lifecycle hiện có.
- [ ] Backup/export model + browser preferences; secret config kiểm kê riêng, không dump vào report.
- [ ] Chạy tests/build web và benchmark file 06. Chưa cài Rust/Tauri hoặc thay dữ liệu thật trước khi xác nhận prerequisites/phạm vi đã được yêu cầu.
- [ ] Chốt Rust/Tauri/JS API/MCP SDK versions từ tài liệu chính thức và lockfiles; ghi Windows target/build requirements.

**Qua lát:** có baseline lặp lại được và danh sách parity. **Rollback:** chưa thay app/data, giữ web đang chạy như cũ.

## L1 — Transport frontend có hai adapter

**Chạm tới:** `src/transport.js` mới; `projects.js`, `runtime.js`, `map.js`, `workspace-tools.js`; tests HTTP/transport.

- [ ] Tách các calls nghiệp vụ theo file 01, giữ origin/header/body/revision guards của web adapter.
- [ ] Caller không giữ URL/method tùy ý; errors thống nhất, cancellation/stale response guard giữ nguyên.
- [ ] Node web vẫn chạy đủ tính năng; import/export/draft và chữ trên flow không đổi.

**Qua lát:** web tests và browser flows đạt, search/reader/diagram không phụ thuộc desktop. **Rollback:** trả caller về adapter cũ, data không đổi.

## L2 — Tauri shell, local assets và quyền tối thiểu

**Chạm tới:** `src-tauri/`, build scripts, frontend Tauri adapter, capability/CSP.

- [ ] Dựng một window main, asset bundle offline, deep links nội bộ, theme và fonts nội bộ.
- [ ] Tauri command ban đầu chỉ health/version và các read fixture; không nạp model thật.
- [ ] IPC restricted commands/local window; không fs/shell/http blanket plugin, không remote web có IPC.
- [ ] Load reader/Mermaid, SVG, search, toolbar, modal; kiểm trên WebView2 thật.

**Qua lát:** shell hoạt động với fixture, có profile app data test riêng. **Rollback:** đóng preview shell, web/data không bị đổi. Đây mới là preview, chưa được gọi là desktop hoàn chỉnh.

## L3 — Rust validator và store trên bản sao

**Chạm tới:** `atlas-core` model/store, Tauri project commands, parity fixtures.

- [ ] Port schema limits, hierarchy/cycle, safe paths, links, revisions và atomic replace Windows.
- [ ] Store create/update/remove + portable export/import đúng khác biệt với migration giữ ID.
- [ ] Shared fixtures Node/Rust; stale write, corrupt store, future schema, disk/ACL/sharing failure.
- [ ] Import bản sao vào app data staging, so IDs/contracts/layout/tasks/links; chưa switch store thật.

**Qua lát:** CRUD/reopen/export round-trip và conflict tests đạt trên bản sao. **Rollback:** bỏ staging preview, giữ backup/source nguyên vẹn.

## L4 — Preferences và migration có ledger

**Chạm tới:** preferences Rust, browser export UI, migration command/ledger, private settings policy.

- [ ] Xuất từ đúng browser origin; nhập read/theme/last/flow settings trong giới hạn; báo field không hỗ trợ.
- [ ] Migration có hash/version/status, retry không duplicate; crash giữa staging/commit có đường hồi phục.
- [ ] Repo tạm offline không làm mất model; token thiếu không làm migration model fail.
- [ ] Secret config copy có kiểm ACL ở đường riêng, không nằm trong file export/public logs.

**Qua lát:** parity dữ liệu người dùng xác minh được, migration idempotent. **Rollback:** đóng writer mới và restore backup tương thích, không hai writer chung store.

## L5 — Snapshot và discovery Rust

**Chạm tới:** repository/discovery modules, sync commands, UI preview/apply, path fixtures.

- [ ] Port canonical containment, exclusions, byte/depth/entry/resource limits; không chạy repo code.
- [ ] Manifest projection/fallback/warnings đúng baseline; symlink/junction/private roots fixtures.
- [ ] Chỉ preview khi đọc; Apply tạo draft có selected nodes + ancestors, giữ authored node/notes/layout và manually removed edges.
- [ ] Hủy scan/late response khi đổi project, không tự scan mọi repo khi mở app.

**Qua lát:** bounded output parity, repo/model không đổi khi chỉ preview. **Rollback:** tắt Rust discovery ở preview, giữ bản web làm đối chiếu; không publish kết quả suy đoán.

## L6 — Runtime Rust và lifecycle

**Chạm tới:** runtime API/auth/artifacts/log parsers, cache/scheduler, view subscriptions.

- [ ] DAG/project reader scope, GET data + fixed reader auth exception; không metadata DB/admin fallback.
- [ ] Exact run/task/try correlation; stale/partial/unknown; legacy dbt totals không đổi thành data-test counts.
- [ ] Bounded body/timeouts, coalescing, backoff, hidden/minimize/resume, cancel route cũ.
- [ ] Network spy fixture phát hiện mọi mutation; live chỉ đọc nếu platform đang sẵn.

**Qua lát:** runtime fixtures parity, trace đúng quyền; UI rõ evidence cũ/offline. **Rollback:** quay preview về trạng thái connector-unavailable có giải thích; không bật dịch vụ ngoài để “sửa” test.

## L7 — MCP Rust tương đương bridge Node

**Chạm tới:** `atlas-mcp`, shared scope/core, config export, SDK client fixtures.

- [ ] Giữ ba tool và project/registry scope của file 05; stdout protocol sạch, errors redacted.
- [ ] Reader thấy committed model trong app data, không ghi store. MCP cache/process lifecycle có giới hạn.
- [ ] Handshake/list/call qua stdio thật, denied project không gọi network, malformed request/EOF không treo.
- [ ] UI xuất path executable/profile đúng; ghi client chưa xác minh cho đến khi có evidence. Không tự sửa config Codex/Claude.
- [ ] Kiểm client config cũ trỏ Node/store cũ: cung cấp cấu hình mới và hướng dẫn cutover; không để client đọc nhầm snapshot cũ mà tưởng live.

**Qua lát:** MCP không cần Node, client fixture đọc đúng model/runtime scope. **Rollback:** giữ client cũ trên snapshot cũ chỉ để đối chiếu và gắn nhãn stale, không coi là parity hoàn chỉnh.

## L8 — Tối ưu có đo và release candidate

**Chạm tới:** renderer nếu profile cần, resource policies, Windows packaging, reports/runbook.

- [ ] Benchmark file 06 trên release build cùng workload web. Sửa bottleneck đã đo, không rewrite canvas mù.
- [ ] Giữ inline detail, numbered connections, list đầy đủ, drag/double click/keyboard và tất cả caller.
- [ ] Cache/log/history caps, no background poll khi ẩn, no per-project WebView/process.
- [ ] Máy/profile test không Node vẫn dùng registry/reader/discovery/runtime/MCP. Không giữ localhost server hoặc dev watcher để app hoạt động.
- [ ] Installer/prerequisite/upgrade/offline/uninstall kiểm đúng phạm vi; chưa kiểm môi trường sạch ghi rõ.
- [ ] Final migration trên bản sao đạt rồi mới cutover nguồn thật; export trước và sau, khóa nguy cơ hai writer.

**Qua lát:** tất cả release gates file 06 đạt, báo số đo/giới hạn và rollback đã diễn tập. **Rollback:** dừng app mới, bảo toàn edits mới, restore dữ liệu/binary tương thích.

## Definition of done của toàn đợt

Desktop giữ đủ tính năng trong README plan, dữ liệu không mất, core/reader/MCP cùng policy, không cần Node thường trực, UI dễ đọc và tài nguyên có số đo trên máy đích. Không đánh dấu hoàn tất chỉ vì shell mở được hoặc `cargo build` xanh. Phần chưa làm phải có issue/giới hạn công khai; không tự đổi thành ngoài phạm vi để hạ gate.
