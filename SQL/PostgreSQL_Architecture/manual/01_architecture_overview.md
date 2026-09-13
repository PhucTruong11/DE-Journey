# Kiến Trúc Tổng Quan PostgreSQL

> PostgreSQL không phải chỉ là nơi bạn gõ SQL và nhận kết quả. Bên dưới, nó là một hệ thống phức tạp với nhiều tầng xử lý. Hiểu kiến trúc giúp bạn debug và tối ưu hiệu quả hơn rất nhiều.

## 1. Mô Hình Client-Server

PostgreSQL hoạt động theo mô hình **Client-Server**:
- **Client** (DBeaver, psql, Python script...) gửi câu SQL qua mạng (TCP/IP, cổng 5432 mặc định).
- **Server** (Postgres Daemon) nhận câu SQL, xử lý, và trả kết quả về.

Mỗi khi một Client kết nối, PostgreSQL tạo ra một **Backend Process** riêng biệt để phục vụ Client đó. Nghĩa là nếu có 100 user kết nối cùng lúc, sẽ có 100 process riêng.

```
Client A ──┐
Client B ──┤──→ Postmaster (Process cha) ──→ Backend Process A
Client C ──┘                               ──→ Backend Process B
                                           ──→ Backend Process C
```

## 2. Các Thành Phần Chính

### 2.1 Process Architecture (Kiến trúc tiến trình)

| Process | Vai trò |
|---------|---------|
| **Postmaster** | Process cha, lắng nghe kết nối mới và sinh ra Backend Process con. |
| **Backend Process** | Mỗi kết nối client có 1 process riêng, chịu trách nhiệm parse, plan, execute query. |
| **Background Writer** | Ghi dữ liệu bẩn (dirty pages) từ Shared Buffer xuống đĩa theo định kỳ. |
| **WAL Writer** | Ghi WAL (Write-Ahead Log) xuống đĩa để đảm bảo dữ liệu không bị mất khi crash. |
| **Checkpointer** | Định kỳ đồng bộ toàn bộ dữ liệu từ bộ nhớ xuống đĩa (checkpoint). |
| **Autovacuum Launcher** | Tự động dọn rác dữ liệu cũ (dead tuples) do MVCC để lại. |
| **Stats Collector** | Thu thập thống kê về bảng, index, query để Query Planner dùng để lên kế hoạch. |

### 2.2 Memory Architecture (Kiến trúc bộ nhớ)

PostgreSQL chia bộ nhớ thành 2 vùng chính:

**a) Shared Memory (Bộ nhớ dùng chung - Tất cả process dùng chung):**
- **Shared Buffers**: Vùng cache lớn nhất. Khi bạn SELECT, dữ liệu được đọc từ đĩa lên đây. Nếu dữ liệu đã có trong Shared Buffers rồi thì không cần đọc đĩa nữa (cache hit). Thường cấu hình bằng khoảng 25% RAM server.
- **WAL Buffers**: Vùng đệm cho Write-Ahead Log trước khi ghi xuống đĩa.
- **CLOG Buffers**: Lưu trạng thái commit/abort của các transaction.

**b) Local Memory (Bộ nhớ riêng - Mỗi Backend Process có riêng):**
- **work_mem**: RAM dành cho mỗi thao tác sort hoặc hash join trong 1 query. Mặc định 4MB. Nếu dữ liệu cần sort vượt quá work_mem, PostgreSQL sẽ phải ghi tạm ra đĩa (cực chậm).
- **maintenance_work_mem**: RAM cho các thao tác bảo trì như VACUUM, CREATE INDEX. Mặc định 64MB.
- **temp_buffers**: Cache cho các bảng tạm (TEMP TABLE).

### 2.3 Storage Architecture (Kiến trúc lưu trữ)

```
$PGDATA/                          <-- Thư mục gốc chứa toàn bộ dữ liệu
├── base/                         <-- Chứa dữ liệu của từng database (mỗi DB là 1 folder con)
│   ├── 16384/                    <-- Database ID = 16384
│   │   ├── 16385                 <-- File dữ liệu của 1 bảng (mỗi bảng là 1 hoặc nhiều file)
│   │   └── 16385_fsm             <-- Free Space Map (bản đồ khoảng trống)
├── pg_wal/                       <-- Write-Ahead Log (nhật ký ghi trước)
├── pg_stat/                      <-- Thống kê runtime
├── postgresql.conf               <-- File cấu hình chính
├── pg_hba.conf                   <-- Cấu hình xác thực (ai được kết nối)
└── pg_ident.conf                 <-- Mapping username OS <-> DB
```

**Heap (Bảng) được tổ chức như thế nào?**
- Mỗi bảng được lưu thành 1 hoặc nhiều file trên đĩa. Mỗi file được chia thành các **Page** (mặc định 8KB).
- Mỗi Page chứa nhiều **Tuple** (dòng dữ liệu).
- Khi bạn INSERT 1 dòng, PostgreSQL tìm Page nào còn chỗ trống (dựa vào Free Space Map) và nhét Tuple vào đó.

## 3. Tóm Tắt Bằng Hình

```
                        +------------------+
  Client (DBeaver) ---->| Postmaster       |
                        +--------+---------+
                                 |
                    +------------+------------+
                    |            |            |
             Backend Proc  Backend Proc  Background Workers
             (Parse, Plan, (Parse, Plan, (WAL Writer,
              Execute)      Execute)      BG Writer,
                    |            |         Autovacuum,
                    +-----+------+         Checkpointer)
                          |
                 +--------+--------+
                 |  Shared Memory  |
                 |  (Shared Buffers|
                 |   WAL Buffers)  |
                 +--------+--------+
                          |
                 +--------+--------+
                 |   Disk Storage  |
                 |  (base/, pg_wal)|
                 +-----------------+
```
