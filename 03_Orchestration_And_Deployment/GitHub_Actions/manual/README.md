# GitHub Actions ⚙️

> **GitHub Actions** là một công cụ CI/CD (Continuous Integration / Continuous Deployment) được tích hợp sẵn bên trong GitHub. Đối với Data Engineer, đây là công cụ đơn giản và mạnh mẽ nhất để bắt đầu tự động hóa các tác vụ.

## Tại sao Data Engineer nên học GitHub Actions đầu tiên?
Trước khi nhảy vào các công cụ điều phối (Orchestration) khổng lồ như Apache Airflow hay Dagster, bạn cần hiểu bản chất của tự động hóa (Automation).
- GitHub Actions hoàn toàn miễn phí.
- Dễ học: Mọi thứ được khai báo bằng file `YAML`.
- Phù hợp cho các pipeline nhỏ, chạy theo lịch hẹn (Cronjob) hoặc chạy khi có người push code lên.

## Use cases phổ biến trong Data Engineering
1. **CI (Kiểm thử tự động):** Mỗi khi Data Engineer push code Python hoặc dbt SQL lên GitHub, Actions sẽ tự động chạy Unit Test, Linting (kiểm tra chuẩn format code) để đảm bảo không ai merge code lỗi vào nhánh `main`.
2. **CD (Triển khai tự động):** Khi code được duyệt, Actions sẽ tự build Docker image và đẩy lên Cloud.
3. **Data Pipeline nhỏ:** Chạy 1 script Python lấy tỷ giá Bitcoin mỗi ngày vào lúc 12:00 đêm và lưu vào file CSV. (Thay vì cắm máy tính chạy 24/24, máy chủ của GitHub sẽ chạy hộ bạn).

## So sánh nhanh với Airflow
- **GitHub Actions:** Tốt nhất cho CI/CD và các job nhỏ, độc lập. Quản lý phụ thuộc phức tạp (Job A xong mới tới Job B, Job C) khá yếu. Không thiết kế riêng cho Data.
- **Apache Airflow:** Tốt nhất cho Data Pipelines phức tạp. Quản lý phụ thuộc (DAGs) siêu mạnh, có sẵn hàng trăm thư viện kết nối đến các DB/Cloud.
