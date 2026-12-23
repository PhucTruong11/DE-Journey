# 02 · Crawling, scraping và ingestion trong flow DE

Đầu vào: nguồn web được phép truy cập, phạm vi pages/entities, source semantics và lịch thu thập. Đầu ra: raw captures/records có lineage, coverage và trạng thái load; sau đó clean/state/model mới tạo dataset dùng cho phân tích.

## 1. Phân biệt các công việc

| Tên | Trách nhiệm | Output |
| --- | --- | --- |
| Crawling | Tìm/duyệt các URLs/pages trong phạm vi đã chốt | URL frontier/visited state và các page captures |
| Scraping/extraction | Lấy fields từ response HTML/structured payload | Source-shaped records + field/source references |
| API extraction | Gọi endpoint theo contract pages/cursor/export | Responses/records + source positions |
| Ingestion | Nhận, vận chuyển, load và xác nhận input theo protocol | Committed raw batches + manifest/checkpoint |
| Clean/state | Parse/domain/normalize, identity/version/dedup | Canonical typed records, rejects và source state |

Crawling và scraping có thể là phần **extract/collection trong ingestion**. Chúng không bắt buộc thành một layer dữ liệu riêng trước ingestion. API không cần crawl website nếu endpoint/export đã cung cấp scope mình cần; chọn source interface theo coverage, quyền và contract thực tế.

## 2. Data layers khác processing stages

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    W["Web pages"] --> C["Crawl scope + fetch"]
    A["API / file / database feed"] --> E["Extract theo source contract"]
    C --> L["Ingestion: load + completion"]
    E --> L
    L --> R["Raw captures / source records + metadata"]
    R --> P["Parse / clean / resolve state"]
    P --> T["Typed canonical tables"]
    P --> Q["Quarantine / hold"]
    T --> M["Model facts / marts"]
    M --> G{"Quality + publish"} --> S["SQL / BI / API serving"]
```

Tên raw/bronze, clean/silver, business/gold là conventions tổ chức dữ liệu, không ép mỗi stage thành một service. HTML extraction có thể xảy ra sau khi lưu response để parser mới replay được. Nếu chỉ lưu extracted fields và bỏ HTML/context, phải ghi rõ không thể replay những fields chưa từng giữ.

## 3. Case: theo dõi giá sản phẩm theo ngày

Question: giá đang hiển thị của SKU thay đổi thế nào giữa các lần quan sát? Chốt shop, currency, variant, khu vực/locale, trạng thái đăng nhập và thời điểm quan sát; cùng URL có thể trả nội dung khác theo context.

| Stage | Input → output | Lỗi cần xử lý |
| --- | --- | --- |
| Discover/fetch | Seed URLs/listing + scope → page responses | Link loop, pagination thiếu, 429, redirect ra ngoài scope |
| Raw commit | Captures + request context → complete batch | HTML ghi dở, thiếu product pages, response không phải content mong muốn |
| Extract fields | Fixed captures + parser version → price/SKU/text | DOM/selector đổi, field missing, error page vẫn HTTP200 |
| Clean/state | Source values → typed price observations | Locale decimal, currency/unit, duplicate delivery, unknown/out-of-stock |
| Model/publish | Valid observations + coverage → price history/comparison | So hai variants khác nhau, thiếu ngày bị gọi là giá0 |

Grain tham chiếu là **shop × SKU × variant × currency × observation instant**, với region/context nếu chúng ảnh hưởng giá. Stable capture ID nhận diện một fetch/capture; parser version nhận diện cách diễn giải nó. Retry xử lý lại cùng capture không tạo observation thứ hai. Fetch mới lúc khác là observation mới, dù price giống hệt.

Không dùng URL một mình làm business key: tracking/query parameters có thể tạo nhiều URLs cho một item, nhưng một URL cũng có thể đổi item/variant. Canonicalization phải giữ parameters có nghĩa; không xóa mọi query string cho tiện dedup.

## 4. State, lookback và coverage

| State | Ý nghĩa | Không được suy ra |
| --- | --- | --- |
| URL frontier/visited | URLs đã tìm/thử trong crawl scope | Mọi products nguồn đều đã được liệt kê |
| Fetch attempt | Request lần nào, status và capture reference | Product valid/active hoặc raw batch đã complete |
| Committed batch ledger | Captures nào downstream được đọc | Parser/model đã đạt quality |
| Canonical observations | State/history được chấp nhận theo identity | Biết chính xác lúc source price bắt đầu thay đổi |

Crawl định kỳ chỉ biết giá **lúc quan sát**, không khôi phục mọi thay đổi giữa hai lần fetch. `fetched_at` là observation/ingestion context, không tự là source_updated_at. Nếu web không cung cấp change marker đáng tin, lookback thường là re-fetch một URL/product scope theo policy, không phải cursor timestamp thần kỳ.

Product biến mất khỏi một listing page có thể do pagination/filter/site lỗi; không kết luận delete chỉ vì không thấy nó. Cần full expected scope, explicit source signal hoặc missing-status policy qua các observations. Chi tiết [incremental/lookback/late data](../../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 5. Khi website đổi layout hoặc format

Giữ raw capture reference, URL/context được phép giữ, fetched time, status/content type, batch/schema/parser versions và errors. Parser v1 tìm nhầm giá gốc thay vì giá giảm vẫn có thể parse thành số hợp lệ; cần field meaning, domain checks và source/sample reconciliation.

DOM đổi khiến price missing thì quarantine/hold affected scope hoặc ghi stale/unknown theo product contract. Không fill0, không giữ last price mà gắn nhãn mới. Parser v2 replay capture cũ tạo processing version mới, không tạo observation-time mới hay ghi đè raw evidence.

HTML response từ HTTP client có thể khác nội dung render bằng JavaScript. Chọn nguồn/API/rendered capture phù hợp requirement; lưu rõ capture representation. Không mặc định thêm browser automation cho mọi website khi API/HTML đã đủ.

## 6. Thu thập có scope và giới hạn tải

Giới hạn domains/paths, URL count, bytes/runtime, concurrency và retries theo source contract. Đọc robots.txt và điều kiện truy cập; Robots Exclusion Protocol là chỉ dẫn crawler, không phải cơ chế cấp quyền truy cập. Không dùng việc thiếu rule robots để suy được phép đọc mọi nội dung. Nguồn: [RFC9309](https://www.rfc-editor.org/rfc/rfc9309.html).

Authentication, pagination/status/timeout và outcome handling theo [HTTP → raw contract](01_http_to_raw_contract.md). Dataset web vẫn cần quyền giữ payload, owner/retention và log không chứa credentials.

Đủ hiểu khi vẽ được crawl/fetch nằm trong ingestion, chỉ ra raw đã giữ gì, và phân biệt source event time với observation time. Đọc tiếp [clean/schema evolution](../../../04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md) và [ingest → publish](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md). Nội dung khái niệm và nguồn đối chiếu **08/12/2026**; không crawl một website thực tế trong repo.
