"""
Notion Trading Data Analysis Script
Phân tích dữ liệu giao dịch từ file CSV (đã export từ Notion).
Thống kê số lệnh, win/loss/miss theo Tuần, Tháng, Năm.

Usage: python analyze_trades.py
"""
import csv
import os
from datetime import datetime
from collections import defaultdict

# ============ CONFIG ============
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
INPUT_FILE = os.path.join(SCRIPT_DIR, "..", "output", "notion_export.csv")
# ================================

def print_average_trades_and_consistency(trades_by_day, all_dates, overall_stats):
    """Print average trades per day/week/month and consistency score."""
    print(f"\nTRUNG BÌNH GIAO DỊCH & ĐỘ ỔN ĐỊNH")
    print("-" * 60)
    
    if not all_dates:
        print("Không có dữ liệu")
        return
    
    # Calculate date range
    all_dates_sorted = sorted(all_dates)
    start_date = all_dates_sorted[0]
    end_date = all_dates_sorted[-1]
    total_days = (end_date - start_date).days + 1
    trading_days = len(trades_by_day)
    
    total_trades = overall_stats["Total"]
    
    # Average per day (trading days only)
    avg_per_trading_day = total_trades / trading_days if trading_days > 0 else 0
    
    # Average per calendar day
    avg_per_calendar_day = total_trades / total_days if total_days > 0 else 0
    
    # Calculate weekly average
    weeks_set = set()
    for dt in all_dates_sorted:
        iso_year, iso_week, _ = dt.isocalendar()
        weeks_set.add((iso_year, iso_week))
    total_weeks = len(weeks_set)
    avg_per_week = total_trades / total_weeks if total_weeks > 0 else 0
    
    # Calculate monthly average
    months_set = set()
    for dt in all_dates_sorted:
        months_set.add(dt.strftime("%Y-%m"))
    total_months = len(months_set)
    avg_per_month = total_trades / total_months if total_months > 0 else 0
    
    print(f"Khoảng thời gian: {start_date.date()} → {end_date.date()}")
    print(f"Tổng ngày calendar: {total_days}")
    print(f"Ngày có giao dịch: {trading_days}")
    print(f"Tổng tuần: {total_weeks}")
    print(f"Tổng tháng: {total_months}")
    print(f"Tổng giao dịch: {total_trades}")
    print()
    print(f"Trung bình giao dịch:")
    print(f"   - Per trading day: {avg_per_trading_day:.2f}")
    print(f"   - Per calendar day: {avg_per_calendar_day:.2f}")
    print(f"   - Per week: {avg_per_week:.2f}")
    print(f"   - Per month: {avg_per_month:.2f}")
    
    # Consistency Score (0-100%)
    # Based on: trading days / total days
    consistency = (trading_days / total_days * 100) if total_days > 0 else 0
    
    # Also consider trade distribution evenness
    if trades_by_day:
        trades_list = list(trades_by_day.values())
        avg_trade = sum(trades_list) / len(trades_list)
        variance = sum((x - avg_trade) ** 2 for x in trades_list) / len(trades_list)
        std_dev = variance ** 0.5
        # Normalize standard deviation to a consistency penalty (0-100)
        # Higher std dev = lower consistency
        if avg_trade > 0:
            cv = (std_dev / avg_trade) * 100  # Coefficient of variation
            evenness_score = max(0, 100 - cv)
        else:
            evenness_score = 0
        
        # Final consistency = average of both metrics
        final_consistency = (consistency + evenness_score) / 2
    else:
        final_consistency = consistency
    
    print()
    print(f"Độ ổn định (Consistency Score): {final_consistency:.1f}%")
    if final_consistency >= 80:
        print("   Rất ổn định (Very consistent)")
    elif final_consistency >= 60:
        print("   Ổn định (Consistent)")
    elif final_consistency >= 40:
        print("   Trung bình (Moderate)")
    else:
        print("   Cần cải thiện (Needs improvement)")

def analyze_data():
    if not os.path.exists(INPUT_FILE):
        print(f"Không tìm thấy file: {INPUT_FILE}")
        print("Vui lòng chạy script notion_to_csv.py trước để lấy dữ liệu.")
        return

    # Data structures to hold aggregated stats
    # format: dict[time_key] = {"total": 0, "Success": 0, "Fall": 0, "Miss": 0, "Draw": 0, "Other": 0}
    stats_by_week = defaultdict(lambda: defaultdict(int))
    stats_by_month = defaultdict(lambda: defaultdict(int))
    stats_by_year = defaultdict(lambda: defaultdict(int))
    stats_by_strategy = defaultdict(lambda: defaultdict(int))
    stats_by_direction = defaultdict(lambda: defaultdict(int))
    overall_stats = defaultdict(int)
    trades_by_day = defaultdict(int)  # For average trades per day
    all_dates = []  # Track all dates for consistency analysis

    with open(INPUT_FILE, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            date_str = row.get("Date", "").strip()
            if not date_str:
                continue  # Bỏ qua nếu không có ngày

            try:
                # Assuming date is in YYYY-MM-DD format. Take the start date if it's a range.
                if "→" in date_str:
                    date_str = date_str.split("→")[0].strip()
                
                dt = datetime.strptime(date_str, "%Y-%m-%d")
            except ValueError:
                continue # Skip invalid date format

            year_key = dt.strftime("%Y")
            month_key = dt.strftime("%Y-%m")
            # ISO calendar returns (year, week_num, weekday)
            iso_year, iso_week, _ = dt.isocalendar()
            week_key = f"{iso_year}-W{iso_week:02d}"

            target = row.get("Target", "").strip()
            # Normalize target names
            if target == "Success":
                status = "Success"
            elif target == "Fall":
                status = "Fall"
            elif target == "Miss":
                status = "Miss"
            elif target in ["Draw", "Break Even"]:
                status = "Draw"
            else:
                status = "Other" # Uncategorized or pending

            strategy = row.get("Strategy", "").strip()
            direction = row.get("Direction", "").strip()

            # Update stats
            for group_dict, key in [
                (stats_by_year, year_key),
                (stats_by_month, month_key),
                (stats_by_week, week_key)
            ]:
                group_dict[key]["Total"] += 1
                group_dict[key][status] += 1
            
            # Strategy stats
            if strategy:
                stats_by_strategy[strategy]["Total"] += 1
                stats_by_strategy[strategy][status] += 1
            
            # Direction stats
            if direction:
                stats_by_direction[direction]["Total"] += 1
                stats_by_direction[direction][status] += 1
            
            # Track for average trades per day
            date_only = dt.strftime("%Y-%m-%d")
            trades_by_day[date_only] += 1
            all_dates.append(dt)
            
            overall_stats["Total"] += 1
            overall_stats[status] += 1

    # Print Report
    print("=" * 60)
    print("BÁO CÁO PHÂN TÍCH GIAO DỊCH (TRADING JOURNAL)")
    print("=" * 60)

    def print_section(title, data_dict):
        print(f"\n{title}")
        print("-" * 60)
        print(f"{'Thời gian':<12} | {'Tổng':<5} | {'Win':<5} | {'Loss':<5} | {'Miss':<5} | {'Draw':<5} | {'Win Rate':<8}")
        print("-" * 60)
        
        # Sắp xếp theo key (thời gian) tăng dần
        for key in sorted(data_dict.keys()):
            stats = data_dict[key]
            total = stats["Total"]
            win = stats.get("Success", 0)
            loss = stats.get("Fall", 0)
            miss = stats.get("Miss", 0)
            draw = stats.get("Draw", 0)
            
            # Tính Win Rate = Win / (Win + Loss) * 100
            decisive_trades = win + loss
            win_rate = (win / decisive_trades * 100) if decisive_trades > 0 else 0.0
            
            print(f"{key:<12} | {total:<5} | {win:<5} | {loss:<5} | {miss:<5} | {draw:<5} | {win_rate:>5.1f}%")

    # Get current time info for real-time options
    today = datetime.now()
    current_year = today.strftime("%Y")
    current_month = today.strftime("%Y-%m")
    iso_year, iso_week, _ = today.isocalendar()
    current_week = f"{iso_year}-W{iso_week:02d}"
    
    # Loop for continuous menu
    while True:
        print("\n" + "=" * 60)
        print("Bạn muốn xem thống kê theo dạng nào?")
        print(f"1. Năm hiện tại ({current_year})")
        print(f"2. Tháng hiện tại ({current_month})")
        print(f"3. Tuần hiện tại ({current_week})")
        print("4. Tất cả tuần (THEO TUẦN)")
        print("5. Tất cả (Theo Năm, Tháng, Tuần)")
        print("6. Phân tích theo STRATEGY (Chiến lược)")
        print("7. Phân tích theo DIRECTION (Long/Short)")
        print("8. Trung bình giao dịch & Độ ổn định")
        print("9. TẤT CẢ (Full report)")
        print("0. Thoát chương trình")
        
        choice = input("\nNhập lựa chọn (0-9) [Mặc định: 5]: ").strip()
        
        if choice == '0':
            print("\nCảm ơn đã sử dụng! Hẹn gặp lại.")
            break
        elif choice == '1':
            print_section(f"NĂM HIỆN TẠI ({current_year})", {current_year: stats_by_year.get(current_year, {})})
        elif choice == '2':
            print_section(f"THÁNG HIỆN TẠI ({current_month})", {current_month: stats_by_month.get(current_month, {})})
        elif choice == '3':
            print_section(f"TUẦN HIỆN TẠI ({current_week})", {current_week: stats_by_week.get(current_week, {})})
        elif choice == '4':
            print_section("THEO TUẦN", stats_by_week)
        elif choice == '6':
            print_section("THEO STRATEGY", stats_by_strategy)
        elif choice == '7':
            print_section("THEO DIRECTION", stats_by_direction)
        elif choice == '8':
            print_average_trades_and_consistency(trades_by_day, all_dates, overall_stats)
        elif choice == '9':
            print_section("THEO NĂM", stats_by_year)
            print_section("THEO THÁNG", stats_by_month)
            print_section("THEO TUẦN", stats_by_week)
            print_section("THEO STRATEGY", stats_by_strategy)
            print_section("THEO DIRECTION", stats_by_direction)
            print_average_trades_and_consistency(trades_by_day, all_dates, overall_stats)
        else:
            print_section("THEO NĂM", stats_by_year)
            print_section("THEO THÁNG", stats_by_month)
            print_section("THEO TUẦN", stats_by_week)

        print("\nTỔNG QUAN (ALL TIME)")
        print("-" * 60)
        total = overall_stats["Total"]
        win = overall_stats.get("Success", 0)
        loss = overall_stats.get("Fall", 0)
        decisive_trades = win + loss
        win_rate = (win / decisive_trades * 100) if decisive_trades > 0 else 0.0
        
        print(f"Tổng số lệnh: {total}")
        print(f"Win (Success): {win}")
        print(f"Loss (Fall): {loss}")
        print(f"Miss: {overall_stats.get('Miss', 0)}")
        print(f"Draw: {overall_stats.get('Draw', 0)}")
        print(f"Chưa rõ kết quả: {overall_stats.get('Other', 0)}")
        print(f"Win Rate (Win/Win+Loss): {win_rate:.1f}%")
        print("=" * 60)
        
        # Ask to continue or exit
        cont = input("\nNhấn Enter để tiếp tục hoặc nhập 'q' để thoát: ").strip().lower()
        if cont == 'q':
            print("\nCảm ơn đã sử dụng! Hẹn gặp lại.")
            break

if __name__ == "__main__":
    analyze_data()
