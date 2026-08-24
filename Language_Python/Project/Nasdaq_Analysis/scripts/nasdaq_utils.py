import pandas as pd
import numpy as np

def calculate_daily_returns(df):
    """Tính toán lợi nhuận hàng ngày dựa trên giá Close."""
    if 'Close' not in df.columns:
        raise ValueError("DataFrame must contain 'Close' column")
    df = df.copy()
    df['Returns'] = df['Close'].pct_change()
    return df

def filter_by_volume(df, threshold):
    """Lọc các phiên giao dịch có khối lượng lớn hơn ngưỡng."""
    if 'Volume' not in df.columns:
        return df
    return df[df['Volume'] > threshold]
