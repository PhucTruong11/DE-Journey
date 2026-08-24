# 📋 Notion Export Tool

Export data từ Notion database ra file CSV.

## Cấu trúc

```
notion_export/
├── scripts/
│   └── notion_to_csv.py    ← Script chính
├── output/
│   └── notion_export.csv   ← File CSV xuất ra
└── README.md
```

## Cách dùng

```bash
python scripts/notion_to_csv.py
```

File CSV sẽ được ghi vào `output/notion_export.csv`.

## Config

Mở `scripts/notion_to_csv.py`, sửa 2 giá trị:
- `NOTION_API_KEY` — API key từ Notion Integration
- `DATABASE_ID` — ID của database cần export
