"""
Notion Database → CSV Export Script
Lấy toàn bộ data từ Notion database và xuất ra file CSV.

Usage: python notion_to_csv.py
Output: ../output/notion_export.csv
"""
import requests
import csv
import json
import sys
import os
from datetime import datetime

# ============ CONFIG ============
NOTION_API_KEY = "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"
DATABASE_ID = "253c86b007f9817d96aacef02881ec26"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "..", "output", "notion_export.csv")
# ================================

HEADERS = {
    "Authorization": f"Bearer {NOTION_API_KEY}",
    "Content-Type": "application/json",
    "Notion-Version": "2022-06-28",
}

BASE_URL = "https://api.notion.com/v1"


def extract_property_value(prop):
    """Extract readable value from a Notion property object."""
    prop_type = prop.get("type", "")

    if prop_type == "title":
        return "".join([t.get("plain_text", "") for t in prop.get("title", [])])

    elif prop_type == "rich_text":
        return "".join([t.get("plain_text", "") for t in prop.get("rich_text", [])])

    elif prop_type == "number":
        return prop.get("number", "")

    elif prop_type == "select":
        sel = prop.get("select")
        return sel.get("name", "") if sel else ""

    elif prop_type == "multi_select":
        return ", ".join([s.get("name", "") for s in prop.get("multi_select", [])])

    elif prop_type == "status":
        status = prop.get("status")
        return status.get("name", "") if status else ""

    elif prop_type == "date":
        date_obj = prop.get("date")
        if date_obj:
            start = date_obj.get("start", "")
            end = date_obj.get("end", "")
            return f"{start} → {end}" if end else start
        return ""

    elif prop_type == "checkbox":
        return prop.get("checkbox", False)

    elif prop_type == "url":
        return prop.get("url", "") or ""

    elif prop_type == "email":
        return prop.get("email", "") or ""

    elif prop_type == "phone_number":
        return prop.get("phone_number", "") or ""

    elif prop_type == "formula":
        formula = prop.get("formula", {})
        f_type = formula.get("type", "")
        return formula.get(f_type, "")

    elif prop_type == "relation":
        return ", ".join([r.get("id", "") for r in prop.get("relation", [])])

    elif prop_type == "rollup":
        rollup = prop.get("rollup", {})
        r_type = rollup.get("type", "")
        if r_type == "array":
            return ", ".join([str(extract_property_value(item)) for item in rollup.get("array", [])])
        return rollup.get(r_type, "")

    elif prop_type == "people":
        return ", ".join([p.get("name", p.get("id", "")) for p in prop.get("people", [])])

    elif prop_type == "files":
        files = prop.get("files", [])
        urls = []
        for f in files:
            if f.get("type") == "file":
                urls.append(f.get("file", {}).get("url", ""))
            elif f.get("type") == "external":
                urls.append(f.get("external", {}).get("url", ""))
        return ", ".join(urls)

    elif prop_type == "created_time":
        return prop.get("created_time", "")

    elif prop_type == "last_edited_time":
        return prop.get("last_edited_time", "")

    elif prop_type == "created_by":
        return prop.get("created_by", {}).get("name", "")

    elif prop_type == "last_edited_by":
        return prop.get("last_edited_by", {}).get("name", "")

    elif prop_type == "unique_id":
        uid = prop.get("unique_id", {})
        prefix = uid.get("prefix", "")
        number = uid.get("number", "")
        return f"{prefix}-{number}" if prefix else str(number)

    return str(prop)


def query_database(database_id):
    """Query all pages from a Notion database (handles pagination)."""
    all_results = []
    has_more = True
    start_cursor = None

    while has_more:
        payload = {"page_size": 100}
        if start_cursor:
            payload["start_cursor"] = start_cursor

        response = requests.post(
            f"{BASE_URL}/databases/{database_id}/query",
            headers=HEADERS,
            json=payload,
            timeout=30,
        )

        if response.status_code != 200:
            print(f"❌ Error {response.status_code}: {response.text}")
            sys.exit(1)

        data = response.json()
        all_results.extend(data.get("results", []))
        has_more = data.get("has_more", False)
        start_cursor = data.get("next_cursor")

        print(f"   Fetched {len(all_results)} records...")

    return all_results


def get_database_info(database_id):
    """Get database title and properties."""
    response = requests.get(
        f"{BASE_URL}/databases/{database_id}",
        headers=HEADERS,
        timeout=30,
    )

    if response.status_code != 200:
        print(f"❌ Error {response.status_code}: {response.text}")
        sys.exit(1)

    return response.json()


def main():
    print("=" * 50)
    print("📋 Notion Database → CSV Export")
    print("=" * 50)

    # Step 1: Get database info
    print("\n🔍 Đọc thông tin database...")
    db_info = get_database_info(DATABASE_ID)
    db_title = "".join([t.get("plain_text", "") for t in db_info.get("title", [])])
    properties = db_info.get("properties", {})

    print(f"   📌 Database: {db_title}")
    print(f"   📊 Số columns: {len(properties)}")
    print(f"   📋 Columns: {', '.join(properties.keys())}")

    # Step 2: Query all data
    print("\n📥 Lấy dữ liệu...")
    results = query_database(DATABASE_ID)
    print(f"   ✅ Tổng: {len(results)} records")

    if not results:
        print("⚠️ Database rỗng, không có data để export.")
        return

    # Step 3: Extract column names (preserve order)
    column_names = list(properties.keys())
    
    if "Tool" in column_names:
        column_names.remove("Tool")
    if "Comments" in column_names:
        column_names.remove("Comments")
        
    if "Strategy" in column_names:
        column_names.remove("Strategy")
        column_names.insert(0, "Strategy")

    print(f"\n📋 Columns: {column_names}")

    # Step 4: Extract rows
    rows = []
    for page in results:
        row = {}
        page_props = page.get("properties", {})
        for col_name in column_names:
            prop = page_props.get(col_name, {})
            row[col_name] = extract_property_value(prop)
        rows.append(row)

    # Step 5: Write CSV
    print(f"\n💾 Ghi file CSV: {OUTPUT_FILE}")
    
    # Đảm bảo folder output tồn tại
    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    
    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=column_names)
        writer.writeheader()
        writer.writerows(rows)

    print(f"   Đã export {len(rows)} rows × {len(column_names)} columns")
    print(f"   File: {OUTPUT_FILE}")

    # Preview first 5 rows
    print(f"\n👀 Preview (5 rows đầu):")
    print("-" * 80)
    for i, row in enumerate(rows[:5]):
        print(f"Row {i+1}: {dict(list(row.items())[:5])}...")  # Show first 5 cols
    print("-" * 80)
    print("\n🎉 Done!")


if __name__ == "__main__":
    main()
