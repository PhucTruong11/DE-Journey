# 04 · Airflow, dbt và phát hành

Trước khi trả lời, xác định đối tượng đang xét là DAG run, task attempt, lần gọi dbt, relation trong database hay phiên dữ liệu mà người xem đang đọc.

## Q25 · Cơ bản

**Airflow và dbt đều có DAG, vì sao cần cả hai?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Airflow điều phối công việc qua nhiều hệ thống. dbt mô tả phụ thuộc model và test trên target. Một lần gọi dbt có thể nằm trong một task Airflow hoặc graph có thể được tách theo model.

<details>
<summary>Hỏi tiếp — Một nhóm chỉ có vài model SQL thì sao?</summary>

Dùng lịch và một lần build nếu đủ SLA và dễ chạy lại. Tách task khi cần cô lập lỗi, tài nguyên hoặc retry có giá trị hơn chi phí khởi động.

</details>

</details>

## Q26 · Cơ bản

**Khi nào dùng source(), ref() và macro?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

source xác định relation nguồn do hệ thống khác quản lý. ref tham chiếu model, seed hoặc snapshot trong graph. Macro sinh SQL hay đóng gói logic dùng chung khi biên dịch.

<details>
<summary>Hỏi tiếp — Có nên đưa mọi phép chia vào macro?</summary>

Chỉ khi chính sách chia cho 0, NULL, đơn vị và kiểu trả về có cùng nghĩa. Macro không nên che khác biệt giữa tỷ lệ đơn hàng và tỷ lệ phiên.

</details>

</details>

## Q27 · Ứng dụng

**View, table và incremental cho báo cáo giờ khác nhau thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

View đánh đổi chi phí build lấy chi phí truy vấn. Table lưu kết quả nhưng cần làm mới. Incremental giảm phần ghi lại nếu xác định đúng tập thay đổi. So chi phí quét, ghi và số lần đọc.

<details>
<summary>Hỏi tiếp — Có unique_key là đủ chống trùng?</summary>

Không. Cần kiểm khóa không NULL và duy nhất ở input lẫn target, cách adapter xử lý merge và dữ liệu cùng version xung đột. unique_key là cấu hình cho chiến lược cập nhật.

</details>

</details>

## Q28 · Ứng dụng

[C2 · Tập quyết định giao số trong 10 phút](20_decision_cases.md#c2--airflow-xanh-dbt-xanh-0700-phải-giao-báo-cáo) khi chỉ có 8/10 cửa hàng.

**DAG xanh nhưng dashboard cũ. Kiểm bốn thứ nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Kiểm kỳ lịch thực tế, trạng thái task bị bỏ qua và trigger rule cuối, bản công bố trong kho, snapshot và cache của dashboard. Đối chiếu cùng run với cùng ngày yêu cầu.

<details>
<summary>Hỏi tiếp — Vì sao task cleanup gây nhầm?</summary>

Nếu task lá dùng all_done rồi thành công, trạng thái tổng hợp có thể che thất bại trước đó. Đặt điều kiện kiểm kết quả bắt buộc và theo dõi độ mới đầu ra riêng.

</details>

</details>

## Q29 · Ứng dụng

**Phân biệt source freshness, data test và reconcile?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Freshness kiểm mốc cập nhật của nguồn được cấu hình. Data test kiểm điều kiện trên dữ liệu. Reconcile so hai phía trên cùng phạm vi như khóa, giá trị và số kỳ.

<details>
<summary>Hỏi tiếp — Nêu trường hợp cả ba đều đạt mà KPI sai.</summary>

Nguồn và đích đều thiếu một nhóm người dùng từ lúc tracking bị hỏng, nhưng có event mới, các khóa còn lại hợp lệ và hai bên bằng nhau. Cần đối chứng từ nguồn độc lập.

</details>

</details>

## Q30 · Chuyên sâu

**dbt snapshot chạy lúc 00:00 mỗi ngày. Khách đổi hạng hai lần trong ngày thì sao?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Snapshot chỉ quan sát trạng thái khi chạy. Nếu hạng đổi A sang B rồi về A trước lần quan sát sau, phiên B có thể mất. Muốn đủ thay đổi cần nhật ký sự kiện hoặc CDC có bảo đảm phù hợp.

<details>
<summary>Hỏi tiếp — Dùng chiến lược timestamp có cứu được phiên B?</summary>

Có thể nhận ra bản A đã được cập nhật nếu updated_at thay đổi, nhưng không thể suy ra nội dung B không còn ở nguồn.

</details>

</details>

## Q31 · Chuyên sâu

**Một macro đổi cách phân loại. Build incremental xanh, dữ liệu cũ vẫn sai. Kế hoạch?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Liệt kê model dùng macro, phạm vi từ ngày nào thay nghĩa, phiên logic và consumer. Đo sai khác trên mẫu cố định. Dựng lại phần lịch sử cần sửa trong vùng riêng rồi kiểm và đổi phiên đọc.

<details>
<summary>Hỏi tiếp — Khi nào không được viết lại toàn bộ lịch sử?</summary>

Khi báo cáo cần giữ số đã phát hành tại thời điểm quyết định. Xuất song song phiên định nghĩa mới và biên bản điều chỉnh, thống nhất ngày áp dụng.

</details>

</details>

## Q32 · Chuyên sâu

**Có 3 lần gọi dbt và một task retry. Ghép manifest với run_results thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Lưu artifact riêng theo run, task, attempt, release và invocation. Tìm kết quả thuộc lần gọi cần xét, nối unique_id với graph tương ứng. So tập model bắt buộc với tập thực sự chạy, kể cả skip và test.

<details>
<summary>Hỏi tiếp — Vì sao không thể chỉ lấy file mới nhất?</summary>

Một lần chạy hẹp có thể ghi đè kết quả trước. Nếu chỉ retry nhánh lỗi, phải chứng minh các ứng viên còn lại vẫn cùng batch, schema và phiên code.

</details>

</details>

## Tự đánh giá

Đạt khi bạn truy được lỗi tới đúng lần thử và xác định phần đã commit. Đọc [luồng Airflow–dbt](../03_Orchestration_And_Deployment/01_Airflow/manual/06_airflow_dbt_release.md), [dbt incremental](https://docs.getdbt.com/docs/build/incremental-models), [snapshot](https://docs.getdbt.com/docs/build/snapshots) và [DAG run](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html).

[Mục lục](README.md) · [Tiếp theo · Warehouse, lakehouse và Spark](05_storage_compute.md)
