# DE Atlas · học và mô hình hóa pipeline trên máy

Workspace local gọn nhẹ để học theo luồng ETL/ELT, khám phá công nghệ theo từng stage và mô hình hóa kiến trúc project cá nhân. Markdown trong repo làm nguồn nội dung; thư viện, sơ đồ Mermaid và mục lục nguồn đều chạy offline trên máy.

[Workspace project](http://127.0.0.1:4173/#projects) dùng để tạo và theo dõi mô hình pipeline thật, độc lập với bản đồ prerequisites khi học.

## Học theo tình huống

[Lộ trình DE](http://127.0.0.1:4173/#learn) mở mặc định. Bảy chặng 00–06 và năm nhánh dùng thứ tự đọc riêng, tách khỏi thứ tự chạy pipeline. Chọn bán lẻ, SaaS hoặc giao vận, nhấn từng bước hoặc phát lần lượt. Chuyển ELT/ETL để xem vị trí biến đổi. Bật **Thiếu dữ liệu** để xem kiểm định chặn báo cáo. Tất cả số liệu ở đây là giả lập trong trình duyệt.

[Three.js](https://threejs.org/docs/pages/OrthographicCamera.html) dùng [Vector3.project](https://threejs.org/docs/pages/Vector3.html) để chiếu hình khối 3D lên SVG và chỉ nạp khi mở lộ trình. Thanh góc nhìn đổi camera. Mô phỏng dừng khi chuyển trang hoặc ẩn tab. Nếu module không tải được, các nút chọn bước vẫn dùng được. Ba nút Extract, Load và Transform chuyển thẳng tới bước tương ứng. Xem đầu vào, đầu ra và chọn Flow DE để mở đúng bước đó.

## Flow DE

- [Flow DE](http://127.0.0.1:4173/#map) thay bản đồ prerequisites bằng quy trình có hướng. ELT đặt load raw trước clean/model; ETL đặt transform trước load target. Mỗi bước ghi vai trò và input/output; điều phối, metadata và vận hành là các bước bổ trợ.
- **Tổng quan** hiển thị toàn bộ chuỗi bước và các nhánh bổ trợ. Chọn một bước để xem công nghệ, phân hệ, khái niệm và tài liệu. Chọn **Mở trên canvas** để định vị lựa chọn trên đồ thị tương tác.
- Bắt đầu ở mức **Cá nhân**. Mức mở rộng bổ sung lựa chọn cloud warehouse/lake/streaming theo workload; không yêu cầu cài mọi công nghệ. Nhấp bước/tech để bung hoặc thu nhánh ngay trên canvas, giữ nguyên cha và các tech khác. Đường nét đứt **Phân cấp** mô tả cha–con, tách khỏi edges data/control/metadata.
- Trong **Canvas**, **Tổng quan** hiện các bước và lựa chọn công nghệ. **Chi tiết · bung hết** mở mọi phân hệ và concept trong flow hiện tại. Có thể thu riêng từng nhánh, chọn node để xem tài liệu/nguồn và quay lại Tổng quan. Chế độ Chi tiết có canvas dài; dùng pan, Vừa ngang hoặc Đi tới công nghệ để định vị.
- Nhấp một lần bung/thu; **nhấp đúp hoặc Enter mở hồ sơ node** trong tab bên cạnh Canvas. Có thể giữ nhiều hồ sơ mở, chuyển tab hoặc đóng từng hồ sơ. Node có các mục **Tổng quan / Nội dung / Kết nối / Bằng chứng**; Nội dung hiển thị Markdown/Mermaid từ thư viện, không tự đọc source repo. Nút “Mở nội dung node” là lựa chọn tương đương cho touch. Danh sách tab giữ trong phiên xem, chưa lưu qua reload.
- Chọn project để đối chiếu các thành phần theo công nghệ/stage trên model đã lưu, rồi mở kiến trúc và contract của project. Đối chiếu này không xác nhận service đang chạy.
- Kéo ô để bố trí, kéo nền để pan; vẫn có con lăn, bàn phím, zoom, Vừa ngang và Danh sách. Scrollbar được ẩn. Vị trí và nhánh mở của Flow DE lưu browser-local; Tổng quan/Chi tiết đặt bố cục tự động mới, Xếp luồng bỏ vị trí kéo trong view. Bố cục v2 giữ lựa chọn ETL/ELT/local/scale của v1 và bố trí lại tọa độ để phù hợp canvas chung. Nhóm tech tổng hợp trong project di chuyển ở view, không đổi contract; node project thật được ghi khi bấm Lưu.

## Mô hình hóa project

1. Mở Workspace project → Tạo project hoặc Liên kết laplaptech_pipeline. Seed LapLapTech được đối chiếu file source ngày **08/12/2026**: ClickHouse → Python → PostgreSQL raw → dbt Bronze/Silver/Gold → Streamlit, có control plane Airflow/Cosmos. Trạng thái “Đã có code” chỉ mô tả implementation được đọc trong repo.
   Project mở ở tab **Tổng quan**: mục tiêu, model/checklist/link counts, repo snapshot và điều hướng đến kiến trúc/hồ sơ node, tech, workflow và sync/công việc. Các con số là model đã lưu, không tự suy ra health của service.
2. Thêm/sửa node: vai trò, tech, stage, grain, key, event/ingestion time, watermark/lookback/replay, quality/publication boundary và đường dẫn bằng chứng. Chọn node cha để phân cấp; xóa nhóm sẽ hỏi rõ số node con/kết nối bị bỏ. Kéo node hoặc nhập X/Y bằng bàn phím.
3. Nối node bằng data/control/metadata edges. Canvas có hai phép chiếu: **Theo tech** gom các thành phần theo công nghệ chính, **Theo cấu trúc** giữ hierarchy tự soạn. Nhấp node có con để bung/thu tại chỗ; các tech khác vẫn hiện. Tổng quan thu các nhóm project, Chi tiết bung mọi cấp. Edges được gộp về tổ tiên còn thấy khi thu nhánh; đường cha–con có ký hiệu riêng. Phím phải/trái hoặc Escape bung/thu, Home/End và các mũi tên hỗ trợ điều hướng. “Xếp luồng” chỉ đổi view; kéo node thật mới đổi tọa độ bản nháp.
4. Bấm **Lưu thay đổi**. Model/checklist lưu trong `local-app/.data/projects.json`, được ghi qua file tạm rồi rename. Revision bảo vệ tab cũ ghi đè tab mới. Khi conflict, xuất JSON bản nháp trước khi tải lại để hợp nhất thủ công.
5. **Tech explorer** hiện thành phần/node con và mục lục tài liệu theo công nghệ. **Liên kết project** khai báo hướng workflow, chia sẻ dữ liệu hoặc tham chiếu; tổng quan có thẻ, bảng, sơ đồ liên project và tìm kiếm/lọc trạng thái.
6. **Sync & theo dõi → Đọc repo & đề xuất** đọc manifest có sẵn (ưu tiên `dbt/target/manifest.json`) hoặc tên file cấu hình. Xem nguồn/thời điểm/cảnh báo, chọn node rồi thêm vào **bản nháp**, bấm Lưu để giữ. Node đã có cùng ID, ghi chú, contract và vị trí được giữ nguyên; node mới tự kèm nhóm cha. Không tự xóa/cập nhật node khi source đổi. Snapshot file có nút làm mới riêng, chỉ bật sau khi lưu bản nháp.
7. Xuất JSON để sao lưu/chuyển máy; Nhập JSON tạo project mới với ID riêng. Mermaid giữ hierarchy bằng subgraph lồng nhau. File export có thể chứa đường dẫn local và ghi chú project; xem lại trước khi chia sẻ.

Đường dẫn repo là thư mục local có sẵn. Atlas không sửa repo liên kết, không thực thi code, không gọi lệnh Docker/dbt/warehouse và không tải source lên dịch vụ ngoài. Snapshot chỉ chứa tên/kích thước/thời điểm sửa tối đa 300 source/config files, depth 5, tối đa 3000 entries; bỏ hidden/secrets/data/build/venv và liên kết ra ngoài. Tên file chỉ là tín hiệu công nghệ. Snapshot không đọc nội dung source để tự suy luận lại graph; model khởi đầu của LapLapTech được khảo sát riêng.

Checklist do người dùng cập nhật. Seed có phần Gold publication tương lai được đánh dấu “Dự kiến”.

Từ lần refresh thứ hai, Atlas so snapshot để liệt kê file mới, đổi kích thước/thời điểm sửa, hoặc không còn thấy. Đây là metadata diff, không phải kiểm nội dung/checksum. Nếu một trong hai lần quét chưa đầy đủ, “không còn thấy” không chứng minh file đã xóa. Snapshot không tự đánh dấu checklist hay sửa graph.

## Chạy trên Windows

Cần Node.js 22+ và npm. Mở terminal tại `local-app/`:

```powershell
npm ci
npm run build
npm start
```

Mở [http://127.0.0.1:4173](http://127.0.0.1:4173). Sau khi build, lần sau chỉ cần `npm start`; nhấn Ctrl+C trong terminal đó để dừng. Script [start-local.ps1](start-local.ps1) build lại nội dung nếu cần rồi chạy server. Port khác dùng biến `PORT` trong chính terminal khởi động; mỗi cổng có vùng lưu cài đặt trình duyệt riêng.

## Nhẹ ở runtime

- HTML/CSS/vanilla JS; không React, Docker, database, Rust toolchain hay watcher ở runtime.
- Server dùng Node standard library, chỉ bind `127.0.0.1`; phục vụ output `dist/` và API model local kiểm origin/header, giới hạn JSON, không expose nội dung repo/backups/environment files.
- Markdown compiler và HTML sanitizer được bundle local. Mermaid được lazy-load lúc mở bài có sơ đồ; không gọi CDN/webfont/telemetry.
- Atlas lưu giao diện và bố cục Flow DE trong trình duyệt. Thư viện không ghi lịch sử đọc. Đường dẫn cũ `#progress` chuyển về `#library`.
- Model project lưu trên server local, còn sau khi xóa browser storage; sao lưu `.data/` hoặc xuất JSON. Thư mục này bị Git ignore, không được đưa vào nội dung build.
- Tài liệu nguồn chính thức chỉ cần mạng khi bấm link ngoài.

## Cập nhật nội dung và kiểm tra

Sửa các manual Markdown trong thư mục học rồi chạy `npm run build`, tải lại trang. Thêm topic trong `topics.mjs` khi cần node mới; build kiểm prerequisite graph/cycles, paths và links. `npm test` kiểm index và server boundaries bằng fixtures cô lập; không chạy ingestion/dbt/backfill hoặc shared services.

`content.json` là snapshot nội dung lúc build, không phải bằng chứng mọi tài liệu đã được xác minh ở ngày build. Mỗi bài ghi nguồn/ngày đối chiếu của chính nó. Các kiến trúc, ví dụ thị trường/ML và con số minh họa không xác nhận project khác đang được triển khai trong repo này.

## Thao tác

- Chọn node để xem role/prerequisites và mở bài. Đường nối trong Flow DE mô tả quan hệ kiến trúc. Phần Đọc trước ở Lộ trình DE mô tả kiến thức tiên quyết.
- Chọn nhánh ở Lộ trình DE hoặc mức triển khai ở Flow DE. Dùng cuộn/kéo nền, +/−/vừa khung; chuyển Danh sách để đọc không cần canvas.
- Ctrl+K tìm toàn nội dung, có/không dấu. Back/Forward của browser giữ route từng bài.
- Thẻ dự án trích một nhánh theo cạnh dữ liệu, ưu tiên đường tới bước phục vụ. Số +N cho biết số bước được thu gọn. Mở kiến trúc để xem đầy đủ.

Nguồn dependencies: [Marked](https://marked.js.org/), [DOMPurify](https://github.com/cure53/DOMPurify), [Mermaid](https://mermaid.js.org/), [esbuild](https://esbuild.github.io/). Phiên bản cụ thể nằm trong package-lock; `npm ci` chỉ cần mạng khi dependencies chưa có.


Flow project dùng mã kết nối ngắn trên canvas, có danh sách nội dung đầy đủ và chọn để tô sáng cạnh. Badge tránh node/mã khác; vùng quá dày giữ nội dung trong list thay vì chồng chữ.
