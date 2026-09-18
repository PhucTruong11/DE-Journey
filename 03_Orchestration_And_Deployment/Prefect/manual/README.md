# Prefect 💧

> **Prefect** là một Next-gen Orchestrator khác (cùng thời với Dagster), nổi tiếng với triết lý: "Code Python của bạn đã là một Data Pipeline, chỉ cần thêm vài decorator là xong".

## Sự khác biệt của Prefect
Nếu **Airflow** bắt bạn phải gò ép code của mình vào khuôn mẫu DAG phức tạp của nó, và **Dagster** bắt bạn phải tư duy theo kiểu Data Assets, thì **Prefect** cố gắng can thiệp ít nhất có thể vào code gốc của bạn.

Bạn chỉ cần có các hàm Python bình thường, viết thêm `@task` và `@flow` lên trên đầu hàm, code của bạn lập tức biến thành một Pipeline có khả năng tự retry khi lỗi, lập lịch chạy, và hiển thị trên Dashboard đẹp mắt.

```python
from prefect import flow, task

@task(retries=3) # Tự động chạy lại 3 lần nếu lỗi
def lay_du_lieu_tu_api():
    return [1, 2, 3]

@task
def luu_vao_database(data):
    print(f"Đã lưu {data}")

@flow # Định nghĩa toàn bộ pipeline
def my_data_pipeline():
    data = lay_du_lieu_tu_api()
    luu_vao_database(data)

if __name__ == "__main__":
    my_data_pipeline()
```

## Ưu điểm của Prefect
- **Cực kỳ thân thiện với Python Developer:** Không cần học cú pháp rườm rà. Code chạy bình thường thế nào thì Prefect chạy như thế.
- **Dynamic Workflows:** Airflow yêu cầu bạn định nghĩa tĩnh DAG trước khi chạy. Prefect cho phép tạo task động ngay trong lúc đang chạy (ví dụ: lấy ra danh sách 100 khách hàng thì tự spawn ra 100 task con).
- **Hybrid Execution:** Giao diện quản lý (UI) nằm trên Cloud của Prefect, nhưng Code và Dữ liệu của bạn được chạy trên máy chủ nội bộ của công ty → Rất an toàn bảo mật.

## Khi nào chọn Prefect?
- Khi team của bạn chủ yếu là Software Engineer / Python Developer muốn xây dựng Data Pipeline một cách nhanh gọn, "Pythonic" nhất.
- Pipeline đòi hỏi sự linh hoạt cao (Dynamic tasks).
