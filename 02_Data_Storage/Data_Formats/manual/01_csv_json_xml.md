# 📖 CSV, JSON, XML — Formats Cơ Bản

## CSV (Comma-Separated Values)

```python
import csv
import pandas as pd

# --- Đọc CSV ---
# Cách 1: csv module
with open("data.csv", "r") as f:
    reader = csv.DictReader(f)
    for row in reader:
        print(row["name"], row["salary"])

# Cách 2: pandas (khuyên dùng)
df = pd.read_csv("data.csv")
df = pd.read_csv("data.csv", sep=";", encoding="utf-8")   # Custom separator

# --- Ghi CSV ---
df.to_csv("output.csv", index=False)
```

## JSON (JavaScript Object Notation)

```python
import json

# --- Đọc JSON ---
with open("data.json", "r") as f:
    data = json.load(f)          # File → dict/list

json_string = '{"name": "An"}'
data = json.loads(json_string)   # String → dict

# --- Ghi JSON ---
with open("output.json", "w") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)   # ensure_ascii=False cho tiếng Việt

# --- Nested JSON (rất phổ biến từ API) ---
response = {
    "data": {
        "users": [
            {"id": 1, "name": "An", "address": {"city": "HCM"}},
            {"id": 2, "name": "Binh", "address": {"city": "HN"}}
        ]
    }
}
# Truy cập nested
users = response["data"]["users"]
city = users[0]["address"]["city"]      # "HCM"

# Flatten với pandas
df = pd.json_normalize(response["data"]["users"])
```

## XML (eXtensible Markup Language)

```python
import xml.etree.ElementTree as ET

# --- Đọc XML ---
tree = ET.parse("data.xml")
root = tree.getroot()

for user in root.findall("user"):
    name = user.find("name").text
    age = user.find("age").text
    print(f"{name}: {age}")
```

```xml
<!-- data.xml -->
<users>
    <user>
        <name>An</name>
        <age>25</age>
    </user>
    <user>
        <name>Binh</name>
        <age>30</age>
    </user>
</users>
```

---

## 💡 Tips

- CSV: cẩn thận với dấu phẩy trong data → dùng `quoting=csv.QUOTE_ALL`
- JSON: `json.dumps()` → string, `json.dump()` → file (nhớ phân biệt)
- XML: ít dùng trong modern DE, chủ yếu gặp ở legacy systems
- Luôn specify `encoding="utf-8"` khi đọc file tiếng Việt
