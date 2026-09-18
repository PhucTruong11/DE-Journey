# Dagster 🐙

> **Dagster** là một công cụ Data Orchestration thế hệ mới (Next-gen Orchestrator), được sinh ra để khắc phục những điểm yếu chí mạng của Apache Airflow.

## Tại sao có Airflow rồi lại sinh ra Dagster?
Trong Airflow, đơn vị cốt lõi là **Task** (Nhiệm vụ). Airflow chỉ quan tâm: "Chạy task A, xong chạy task B. Task A chạy lệnh Python, task B chạy lệnh SQL". Airflow KHÔNG HỀ BIẾT task A tạo ra dữ liệu gì, và task B tiêu thụ dữ liệu gì.

Với Dagster, đơn vị cốt lõi là **Data Assets** (Tài sản dữ liệu - VD: Bảng "Doanh thu ngày", File "users.csv"). Dagster được gọi là kiến trúc **Data-Aware** (Nhận thức được dữ liệu).
- Dagster biết chính xác hàm Python của bạn nhận vào File A và nhả ra Bảng B.
- Giao diện (UI) của Dagster vẽ ra một bản đồ kết nối các dữ liệu (Data Lineage) tuyệt đẹp, thay vì chỉ vẽ các cục Task vô hồn như Airflow.

## Ưu điểm của Dagster
- **Phát triển cục bộ (Local Development):** Code và test Dagster trên máy cá nhân cực kỳ dễ (Airflow rất nặng và khó setup ở máy cá nhân).
- **Tích hợp dbt xuất sắc:** Vì dbt cũng tư duy theo "Asset" (bảng), nên Dagster + dbt là một cặp bài trùng hoàn hảo trong ELT hiện đại.
- **Dễ dàng Unit Test:** Việc viết test cho logic pipeline trong Dagster rất tự nhiên.

## Khi nào chọn Dagster?
- Khi bạn xây dựng Data Platform từ đầu (greenfield project) và muốn dùng công cụ hiện đại nhất.
- Khi team của bạn làm việc rất nhiều với dbt, Pandas, Spark và muốn quản lý chặt chẽ "đầu vào - đầu ra" của dữ liệu.
