# 🖧 Networking Fundamentals cho Data Engineer

> Kiến thức mạng cơ bản — đủ dùng để hiểu cách data di chuyển giữa các hệ thống.

---

## 1. Mô hình TCP/IP (4 Lớp)

```
┌────────────────────────────────────────┐
│  4. Application Layer                  │  ← HTTP, FTP, DNS, SMTP, Kafka Protocol
│     (Ứng dụng giao tiếp trực tiếp)     │
├────────────────────────────────────────┤
│  3. Transport Layer                    │  ← TCP (tin cậy), UDP (nhanh)
│     (Đảm bảo dữ liệu đến đúng nơi)    │
├────────────────────────────────────────┤
│  2. Internet Layer                     │  ← IP addressing, routing
│     (Định tuyến gói tin giữa mạng)      │
├────────────────────────────────────────┤
│  1. Network Access Layer               │  ← Ethernet, Wi-Fi, phần cứng
│     (Truyền bit qua dây/sóng)           │
└────────────────────────────────────────┘
```

### TCP vs UDP

| Tiêu chí | TCP | UDP |
|---|---|---|
| **Đặc điểm** | Connection-oriented, tin cậy | Connectionless, nhanh |
| **Đảm bảo** | Dữ liệu đến đúng thứ tự, không mất | Không đảm bảo, có thể mất gói |
| **Use case DE** | Database connections, API calls, Kafka | DNS lookup, logging, streaming metrics |
| **Ví dụ** | PostgreSQL (port 5432), HTTP/HTTPS | Video streaming, IoT sensor data |

---

## 2. DNS — Domain Name System

> DNS = "Danh bạ điện thoại" của Internet. Chuyển đổi tên miền → IP address.

### Quy trình DNS Resolution

```
Browser: "google.com là IP gì?"
    │
    ▼
Local DNS Cache → Có? → Trả về IP
    │ Không
    ▼
Recursive DNS Resolver (ISP / 8.8.8.8)
    │
    ▼
Root Name Server → ".com" ở đâu?
    │
    ▼
TLD Name Server (.com) → "google.com" ở đâu?
    │
    ▼
Authoritative Name Server → IP: 142.250.xx.xx
```

### Tại sao DE cần biết DNS?
- Pipeline gọi API bằng domain name → DNS fail = pipeline fail
- Private DNS trong VPC (AWS/GCP) để service giao tiếp nội bộ
- DNS caching ảnh hưởng đến failover (TTL setting)

---

## 3. Load Balancing — Phân phối tải

> Phân phối traffic/requests đến nhiều server để không server nào bị quá tải.

### Các thuật toán phổ biến

| Thuật toán | Cách hoạt động | Khi nào dùng |
|---|---|---|
| **Round Robin** | Lần lượt từng server (A → B → C → A...) | Các server cùng cấu hình |
| **Least Connections** | Gửi đến server đang ít kết nối nhất | Khi request có thời gian xử lý khác nhau |
| **IP Hash** | Hash IP client → luôn đến cùng 1 server | Cần session persistence |
| **Weighted** | Server mạnh nhận nhiều traffic hơn | Servers có cấu hình khác nhau |

### Ứng dụng trong Data Engineering
- **Kafka Cluster**: Producers/consumers được phân phối giữa các brokers
- **Spark**: Driver phân phối tasks cho executors
- **Database replicas**: Read queries phân phối giữa các read replicas
- **API Gateway**: Phân phối requests đến microservices

---

## 4. Ports & Protocols thường gặp

### Ports quan trọng cho DE

| Port | Service | Ghi chú |
|---|---|---|
| `22` | SSH | Remote access vào server |
| `80` | HTTP | Web traffic (không mã hóa) |
| `443` | HTTPS | Web traffic (mã hóa SSL/TLS) |
| `5432` | PostgreSQL | Database connection |
| `3306` | MySQL | Database connection |
| `27017` | MongoDB | NoSQL database |
| `6379` | Redis | Cache/Message broker |
| `9092` | Apache Kafka | Event streaming |
| `8080` | HTTP alt / Airflow UI | Web applications |
| `8888` | Jupyter Notebook | Data exploration |
| `4040` | Spark UI | Monitoring Spark jobs |
| `3000` | Grafana | Monitoring dashboards |
| `9090` | Prometheus | Metrics collection |

> **Tip**: Khi Docker container không kết nối được, 90% là do port mapping sai hoặc firewall chặn.

---

## 5. Firewall, VPN & Network Security cơ bản

### Firewall
- **Là gì?** Bộ lọc traffic — cho phép hoặc chặn kết nối dựa trên rules
- **Security Group (AWS)** = Firewall ở mức instance
- **Network ACL** = Firewall ở mức subnet
- **Ví dụ rule**: Chỉ cho phép IP của công ty truy cập database (port 5432)

### VPN (Virtual Private Network)
- Tạo "đường hầm" mã hóa qua Internet
- DE dùng VPN để kết nối an toàn từ local → cloud private network
- AWS VPN, WireGuard, OpenVPN

### Private vs Public Network

| | Public | Private |
|---|---|---|
| **Truy cập** | Ai cũng truy cập được | Chỉ trong nội bộ mạng |
| **Ví dụ** | Public API, website | Database, internal services |
| **IP range** | Routable trên Internet | 10.x.x.x, 172.16-31.x.x, 192.168.x.x |
| **Trong Cloud** | Public subnet | Private subnet (VPC) |

### VPC (Virtual Private Cloud)
```
┌─── VPC (10.0.0.0/16) ──────────────────────┐
│                                              │
│  ┌── Public Subnet ──┐  ┌── Private Subnet ──┐
│  │  • Web Server      │  │  • Database         │
│  │  • Load Balancer   │  │  • Kafka Cluster     │
│  │  • Airflow UI      │  │  • Spark Workers     │
│  └────────────────────┘  └─────────────────────┘
│           │                       │
│      Internet Gateway        NAT Gateway
│           │                   (outbound only)
└───────────│───────────────────────┘
            │
        Internet
```

> **Best practice**: Database và data pipeline luôn đặt trong **private subnet**. Chỉ expose UI/API qua public subnet + load balancer.

---

## 6. Checklist kiến thức Networking cho DE

- [ ] Hiểu 4 lớp TCP/IP và vai trò từng lớp
- [ ] Phân biệt TCP vs UDP, biết DE dùng TCP ở đâu
- [ ] Hiểu DNS resolution cơ bản
- [ ] Biết các port thường dùng (5432, 9092, 8080...)
- [ ] Hiểu Load Balancing là gì và tại sao cần
- [ ] Phân biệt Public vs Private network
- [ ] Hiểu VPC cơ bản (public/private subnet)
- [ ] Biết tại sao database phải nằm trong private subnet
