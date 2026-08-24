# 📖 Networking Fundamentals

> Kiến thức đủ dùng cho DE — không cần đi sâu như Network Engineer.

## TCP/IP Model (4 lớp)

```
┌────────────────────────────┐
│ 4. Application Layer       │  HTTP, DNS, FTP, SSH, SMTP
├────────────────────────────┤
│ 3. Transport Layer         │  TCP (tin cậy), UDP (nhanh)
├────────────────────────────┤
│ 2. Internet Layer          │  IP, ICMP, ARP
├────────────────────────────┤
│ 1. Network Access Layer    │  Ethernet, WiFi
└────────────────────────────┘
```

## TCP vs UDP

| TCP | UDP |
|-----|-----|
| Tin cậy, đảm bảo nhận đủ | Nhanh, không đảm bảo |
| HTTP, SSH, Database | DNS, Video streaming, Gaming |
| 3-way handshake | Fire and forget |

## DNS — Domain Name System

```
Browser: "api.example.com" → DNS Server → "93.184.216.34" → Connect
```

## Ports Thường Gặp (DE cần nhớ)

| Port | Service | Ghi chú |
|------|---------|---------|
| 22 | SSH | Remote login |
| 80 | HTTP | Web (không mã hóa) |
| 443 | HTTPS | Web (mã hóa) |
| 3306 | MySQL | Database |
| 5432 | PostgreSQL | Database |
| 6379 | Redis | Cache |
| 8080 | HTTP Alt / Airflow | Web apps |
| 9092 | Kafka | Messaging |
| 27017 | MongoDB | NoSQL |

## Load Balancing

```
Client → Load Balancer → Server 1
                       → Server 2
                       → Server 3
```

| Thuật toán | Mô tả |
|-----------|--------|
| **Round Robin** | Lần lượt từng server |
| **Least Connections** | Server ít connection nhất |
| **IP Hash** | Cùng IP → cùng server |

## VPC / Network Security

- **VPC** (Virtual Private Cloud) — mạng riêng trên cloud
- **Public subnet** — có internet access
- **Private subnet** — chỉ internal (database nên đặt ở đây)
- **VPN** — kết nối an toàn vào private network
