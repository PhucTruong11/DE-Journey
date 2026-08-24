## 3. ACID Properties

| Property | Ý nghĩa | Ví dụ |
|---|---|---|
| **Atomicity** | Transaction = all or nothing | Chuyển tiền: trừ A + cộng B phải cùng thành công hoặc cùng rollback |
| **Consistency** | Data luôn hợp lệ theo rules | Số dư không âm, FK phải tồn tại |
| **Isolation** | Transactions không ảnh hưởng lẫn nhau | 2 người mua cùng 1 sản phẩm cuối cùng |
| **Durability** | Data đã commit không bị mất | Server crash sau commit → data vẫn còn |

### Isolation Levels

| Level | Dirty Read | Non-repeatable Read | Phantom Read |
|---|---|---|---|
| READ UNCOMMITTED | ✅ Có | ✅ Có | ✅ Có |
| READ COMMITTED | ❌ Không | ✅ Có | ✅ Có |
| REPEATABLE READ | ❌ Không | ❌ Không | ✅ Có |
| SERIALIZABLE | ❌ Không | ❌ Không | ❌ Không |

```sql
-- Set isolation level
BEGIN;
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
-- ... operations ...
COMMIT;
```

---
