# 04 · Giữ UI/UX, diagram và Architecture Studio khi chuyển desktop

**Mục tiêu:** giữ thao tác đã dùng được, thay transport và tối ưu có số đo. Không viết lại UI bằng framework mới chỉ vì backend chuyển Rust.

## Navigation và view ownership

Sidebar: Workspace project, Architecture Studio, Vận hành, MCP & kết nối, Flow DE, Thư viện, Tiến độ đọc, Nguồn. Không khôi phục tab Công việc xuyên project. Checklist vẫn thuộc Sync & theo dõi của mỗi project.

Trong project giữ Tổng quan, Kiến trúc & flow, Tech explorer, Liên kết project, MCP, Sync & theo dõi, Runtime chỉ đọc. Tabs hồ sơ node sống bên trong canvas. Route legacy `#tasks` chuyển về workspace; deep link project/view/doc vẫn hoạt động. Không load URL bên ngoài thành nội dung WebView có quyền IPC.

Mỗi view sở hữu callbacks/listeners/subscriptions/dialog của nó. Đổi view dispose đúng phần cũ; không đóng dialog của view khác hoặc để polling ngầm. Dirty draft chặn điều hướng/đóng cửa sổ theo confirm hiện tại; save lỗi vẫn giữ draft.

## Diagram contract

| Thao tác | Kết quả bắt buộc |
| --- | --- |
| Click node có con | Bung/thu ngay trong forest chung; giữ root/sibling/tech khác |
| Double click hoặc Enter | Nội dung node thật trong tab hồ sơ; không toggle nhánh hai lần |
| Drag node | Đổi vị trí; chỉ authored node mới đánh dấu model dirty |
| Drag nhóm tech ảo | Đổi layout view, không ghi đè tọa độ authored |
| Tổng quan / Chi tiết bung hết | Thay projection, không xóa node khỏi model |
| Pan/zoom/fit | Giữ khả năng truy cập toàn graph, không làm mất cạnh ngoài màn hình |
| Chọn mã kết nối | Tô sáng đúng edge/nhánh tổng hợp, không edit hoặc trigger gì |

Hierarchy edge biểu diễn cha/con; data/control/metadata biểu diễn quan hệ hệ thống. Khi thu nhóm, gộp cạnh qua ancestor đang thấy, giữ count và danh sách nội dung gốc. Không đổi một cạnh metadata thành data để dễ vẽ.

## Chữ trên đường nối

Baseline mới dùng mã ngắn 01/02… trên canvas, tránh node box và badge khác. Nội dung đầy đủ nằm trong **Danh sách kết nối**, có from → to, kind, labels và count tổng hợp; dùng button keyboard được để highlight đường. Mã chỉ có ý nghĩa trong góc nhìn hiện tại, không phải persistent edge ID.

Khi không còn chỗ gần đường nối, ẩn badge thay vì đè chữ; không bỏ edge hoặc mất nội dung trong list. Các badge vẽ sau paths để đường khác không cắt qua chữ. Hành vi này phải giữ khi port; không bật lại mọi nhãn dài ở midpoint như bản cũ.

Kiểm trường hợp 7 tech root nhiều cạnh giao nhau, cùng from/to khác kind, reverse edge, cùng cột, label dài, HTML trong label, mở nhánh và kéo node sát nhau. Vị trí badge là view state, không phải tọa độ model.

## Tối ưu graph mà vẫn giữ “bung hết”

1. Trước hết đo layout, geometry, DOM/SVG count, pointer latency, memory ở overview/detail.
2. Chỉ compute lại phần đổi khi drag, dùng requestAnimationFrame coalescing; không gọi IPC/core cho mỗi pointer move.
3. Giữ logical expanded tree đầy đủ, chỉ render viewport + overscan khi thực sự cần. Search/focus phải đưa node chưa render vào view được.
4. Không tính parent/child paths như execution edges qua router đắt tiền. Có cache theo graph revision + projection + expansion + layout.
5. Chỉ mount một reader/hồ sơ đang active; Mermaid lazy-load, không render lại mọi tab ẩn.

Không đặt giới hạn 100 DOM node rồi mất các node còn lại mà không có navigation. Culling/virtualization chỉ triển khai khi số đo cần; graph nhỏ giữ renderer hiện có.

## Studio và project workflow

```mermaid
---
config:
  look: classic
---
flowchart LR
  Pick[Chọn mẫu / canvas trống] --> Preview[Preview, source docs, tradeoffs]
  Preview --> Create[Tạo project ID riêng]
  Create --> Edit[Custom map / hierarchy / contracts]
  Edit --> Save[Save revision]
  Save --> Link[Liên kết repo + project dependency]
  Link --> Read[Sync preview / Runtime / MCP reader]
```

Template factory vẫn dùng chung validator. Không tạo store riêng cho custom map. Repo binding tùy chọn; chưa có repo vẫn có thể thiết kế. Mẫu local ELT, warehouse ELT, ETL, lakehouse, streaming giữ đánh đổi rõ ràng; không tự cài tech stack hoặc sinh runtime health. Import discovery không ghi đè chỉnh sửa thủ công.

## Accessibility, responsive và content

- Giữ system fonts, theme tokens, SVG nội bộ; không webfont/CDN hoặc animation chạy nền liên tục.
- Keyboard: node navigation, Enter, Space, Escape, focus ring, dialog focus return; connection list thay cho đường SVG không đọc được bằng screen reader.
- Ẩn scrollbar chỉ về hình thức; giữ scroll/pan/keyboard và dấu hiệu còn nội dung. Không khóa zoom của người dùng.
- Kiểm 375/768/1440px và Windows display scaling 125/150%; ưu tiên layout không tràn trang, canvas có vùng cuộn riêng.
- Markdown sanitize; relative links chỉ tới content được đóng gói. Link ngoài mở browser OS qua allowlist HTTPS, không command/UNC/file URL tùy ý.
- Export/import file dùng dialog/transport desktop, có lỗi rõ ràng và không ghi đè file người dùng vô tình.

Gate: browser tests cũ còn đạt; chạy cùng thao tác trên WebView2 release, không chỉ mock `invoke`. Click/drag/double click và labels không chồng phải kiểm ảnh/DOM thật. Chưa đo đủ thì không tuyên bố Rust đã giải quyết performance canvas.
