import pytest
import pandas as pd
import numpy as np
from scripts.nasdaq_utils import calculate_daily_returns, filter_by_volume

@pytest.fixture
def sample_market_data():
    """Tạo dữ liệu mẫu để test."""
    data = {
        'Date': pd.date_range(start='2023-01-01', periods=5),
        'Close': [100, 105, 102, 108, 110],
        'Volume': [1000, 2000, 1500, 3000, 2500]
    }
    return pd.DataFrame(data)

def test_calculate_daily_returns_success(sample_market_data):
    """Kiểm tra tính toán lợi nhuận thành công."""
    result = calculate_daily_returns(sample_market_data)
    
    assert 'Returns' in result.columns
    assert pd.isna(result['Returns'][0])  # Dòng đầu tiên phải là NaN
    assert result['Returns'][1] == pytest.approx(0.05)  # (105-100)/100

def test_calculate_daily_returns_missing_column():
    """Kiểm tra lỗi khi thiếu cột Close."""
    df = pd.DataFrame({'Open': [100, 105]})
    with pytest.raises(ValueError, match="DataFrame must contain 'Close' column"):
        calculate_daily_returns(df)

def test_filter_by_volume(sample_market_data):
    """Kiểm tra bộ lọc khối lượng."""
    threshold = 2000
    result = filter_by_volume(sample_market_data, threshold)
    
    # Chỉ có dòng 4 (3000) và dòng 5 (2500) thỏa mãn
    assert len(result) == 2
    assert all(result['Volume'] > threshold)
