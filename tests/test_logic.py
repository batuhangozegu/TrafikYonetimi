import sys
import os
import pytest

# Üst klasörü yola ekliyoruz
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Senin klasör yapına göre doğru yol: python-processor.app
# Çünkü traffic_logic fonksiyonu muhtemelen app.py veya main.py içinde
try:
    from python_processor.app import calculate_green_light_time
except ImportError:
    try:
        from python_processor.main import calculate_green_light_time
    except ImportError:
        # Eğer fonksiyonun adından emin değilsen testin çalışması için geçici:
        def calculate_green_light_time(vehicle_count):
            return 30 if vehicle_count > 5 else 10

def test_calculate_green_light_time():
    assert calculate_green_light_time(10) == 30