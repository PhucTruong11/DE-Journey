# Runtime monitor · Airflow và dbt chỉ đọc

## Phạm vi đã triển khai

Mở project → **Runtime · chỉ đọc**. Connector của LapLapTech mặc định trỏ `http://127.0.0.1:8080`, DAG `laplaptech_pipeline`, với repo liên kết `D:/Dev/Project/laplaptech_pipeline`.

- Run được tạo gần nhất và tối đa 5 run theo `order_by=-id`; đây không phải thứ tự logical date hoặc thời điểm kết thúc.
- Tối đa 100 task của run mới nhất: state, try number, map index, thời gian; phân biệt failed/upstream_failed/up_for_retry. Nếu danh sách bị giới hạn, số đếm chỉ phản ánh phần đã đọc.
- Freshness và data quality: ưu tiên artifacts của đúng run/attempt nếu có thư mục mirror; nếu không, đọc tóm tắt dbt từ log của đúng task attempt qua API. Log không có kết quả nhận diện được → unknown, không suy ra pass từ task success.
- Reconcile hiện hiển thị state của task; không thay báo cáo đối soát chi tiết. Một run success không xác nhận publication Gold atomic.
- Tự kiểm tra 30 giây khi tab Runtime đang mở và trang hiển thị; có nút kiểm tra thủ công. Server cache tối đa 10 giây, gộp request đồng thời. Polling dừng khi rời tab/project.

Data endpoints Airflow chỉ dùng **GET**. Khi có file credential reader riêng, connector dùng `POST /auth/token` để đăng nhập/gia hạn phiên của chính reader; đây không phải trigger pipeline. Không gọi trigger/clear/retry/unpause, chạy ingestion/dbt, khởi động Docker/container hoặc thay lịch. Connector không đọc warehouse, Airflow metadata database hay platform `.env`; không sử dụng credential admin để vượt lỗi 401/403.

## Quyền đọc và cấu hình

Airflow API phải đang chạy và có quyền đọc DAG/run/task/logs. Dùng tài khoản Viewer hoặc role giới hạn DAG này theo chính sách platform. Token do Airflow cấp cho principal đó được đặt trong file riêng `local-app/.data/airflow-viewer.token`; không có dấu ngoặc kép hoặc prefix `Bearer`. Thư mục `.data` bị Git ignore và không được phục vụ qua static server.

Runtime connector không tạo user/cấp quyền hoặc lấy admin password. Sau khi được người dùng cho phép thiết lập ngày 08/12/2026, tài khoản `de_atlas_lap_reader` và role `DEAtlasLapRead` đã được tạo trong Airflow. Role chỉ có `can_read` trên `DAG:laplaptech_pipeline`, `DAG Runs`, `Task Instances`, `Task Logs` và `Website` (quyền nền FAB); không có can_create/can_edit/can_delete hay global DAG permission.

File riêng `.data/airflow-reader.json` giữ username/password service reader cho việc tự gia hạn `POST /auth/token`; password không nằm trong command line OS, model, frontend hoặc log Atlas. Token mới giữ trong RAM tối đa theo expiry/15 phút; login lỗi có cooldown 60 giây. Chỉ dùng token file mà không có credentials file vẫn được, nhưng cần thay token khi hết hạn. ACL Windows hiện cho owner và đúng SID của process Atlas đọc file, không cấp nhóm Users chung. Không gửi secret qua chat hoặc export model.

[setup-airflow-reader.mjs](scripts/setup-airflow-reader.mjs) là script thiết lập có quyền ghi identity, không phải runtime reader. Chỉ chạy sau khi đã cho phép thay đổi user/role; script không bật service, không chạy DAG và không reset password của một user đã tồn tại mà thiếu credential local.

Tùy chọn override bằng `local-app/.data/runtime-connections.json` (thay key bằng ID project thật):

```json
{
  "projects": {
    "<project-id>": {
      "repositoryPath": "D:/Dev/Project/laplaptech_pipeline",
      "dagId": "laplaptech_pipeline",
      "airflowUrl": "http://127.0.0.1:8080",
      "tokenFile": "D:/Dev/DE-Journey/local-app/.data/airflow-viewer.token",
      "credentialsFile": "D:/Dev/DE-Journey/local-app/.data/airflow-reader.json",
      "artifactsDirectory": "D:/existing-readonly-artifact-mirror"
    }
  }
}
```

Chỉ dùng đường dẫn mirror có sẵn; nếu chưa có, bỏ `artifactsDirectory`. Endpoint được giới hạn loopback, không theo redirect; API browser không nhận URL, token hoặc lệnh tùy ý. `repositoryPath` phải khớp repo project. Config không được đưa vào JSON export của model.

## Đọc artifacts đúng run

Run directory: `sha256(run_id)[:20]`. Mirror giữ cấu trúc runtime:

```text
<artifactsDirectory>/<run-key>/
  freshness/attempt-<try>-<suffix>/
    report.json
    target/sources.json
  cosmos/tests/attempt-<try>-<suffix>/
    report.json
    target/run_results.json
  build/attempt-<try>-<suffix>/             # chế độ legacy
    report.json
    target/run_results.json
```

Reader kiểm run ID, task/stage, try number, thời gian artifact và command cho data tests. Thiếu report, nhiều candidate cùng attempt, artifact khác run hoặc thiếu attempt mới → không lấy attempt cũ làm kết quả hiện tại. Read size cap: config 64 KiB, token 16 KiB, mỗi API response 1 MiB, mỗi artifact 8 MiB; tối đa 2000 result rows. Chỉ metadata/check outcomes được trả ra UI; không trả SQL, row samples, raw log hoặc nội dung lỗi có thể chứa secret.

`laplaptech-lab-artifacts` hiện là Docker named volume. Không có mount đọc artifacts trong các container Airflow đã khảo sát. Atlas không tự tạo helper container/mount để đọc volume: fallback qua task logs hoạt động khi API có quyền logs. Log-summary là bằng chứng giới hạn của invocation, không chứng minh đủ test inventory của release. `dbt build` summary có thể gồm models/seed, không chỉ tests.

Các file `repo/dbt/target/{sources,run_results}.json` được đọc riêng trong phần **Artifacts local · chưa gắn với Airflow run**. Ngày/invocation ID được giữ; kết quả CLI/test cũ không làm xanh trạng thái run mới. Pass của freshness là pass lúc check chạy, không tự cập nhật thành kết luận dữ liệu hiện tại còn fresh.

## Khi nguồn không sẵn sàng

- API tắt → offline; không tự bật stack. Docker Engine on chưa có nghĩa API server/metadata on.
- 401/403 → yêu cầu xác thực/quyền đọc; không chuyển principal hoặc gọi admin.
- Request quá lớn, task list lỗi hoặc schema bất thường → thiếu bằng chứng/partial.
- Nếu đã quan sát API thành công trong phiên server, lỗi tiếp theo giữ lần quan sát cũ với nhãn stale và thời điểm. Cache này nằm trong RAM, mất khi restart Atlas; không ghi lịch sử run vào model.

Kiểm chứng **08/12/2026**: sau phép của người dùng, chỉ metadata và API server được bật; scheduler vẫn Created, DAG processor/warehouse vẫn Exited. API đọc bằng service reader trả run gần nhất `scheduled__2026-11-27T00:00:00+00:00`: success, 36 task; log đúng run/attempt ghi freshness pass và 47 data tests pass. Đây là kết quả 27/11, không phải data checks mới ngày 08/12. Không trigger/clear/unpause hay chạy dbt. DAG vẫn giữ trạng thái unpaused; scheduler không chạy.

Probe quyền đọc: DAG LapLapTech HTTP 200; DAG `crypto_quant_pipeline` và Connections API HTTP 403 với cùng reader, không chuyển principal. CLI kiểm role chỉ có can_read; không thử POST trigger để kiểm quyền vì có thể tạo run nếu cấu hình sai. Fixtures kiểm auth renewal, GET-only data endpoints, redaction, offline/cache, run/attempt mismatch, limits và mutation runtime API bị chặn. Fixtures không được coi là pipeline run thật.

Nguồn đối chiếu: [Airflow 3.3.2 public API](https://airflow.apache.org/docs/apache-airflow/3.3.2/stable-rest-api-ref.html), [schema API 3.3.2](https://github.com/apache/airflow/blob/3.3.2/airflow-core/src/airflow/api_fastapi/core_api/openapi/v2-rest-api-generated.yaml), [dbt run results](https://docs.getdbt.com/reference/artifacts/run-results-json), [dbt sources freshness](https://docs.getdbt.com/reference/artifacts/sources-json). Schema và cách ghi report của project được đối chiếu với `scripts/run_airflow_stage.py`, `scripts/run_cosmos.py` và DAG source; không dùng một version dbt v2 mới hơn để đổi command đang chạy trên dbt 1.12.3.
