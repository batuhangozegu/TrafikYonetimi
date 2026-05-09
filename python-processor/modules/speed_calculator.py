import cv2
import numpy as np
from collections import defaultdict

class SpeedCalculator:
    """
    Frame-to-frame + Perspektif Düzeltmesi ile hız hesaplama.
    Araç ekranın altına yaklaştıkça (kameraya yakın) düzeltme uygulanır.
    """

    def __init__(self, fps: float, frame_height: int, frame_width: int,
                 real_distance_meters: float = 10.0):
        self.fps = fps if fps > 0 else 30.0
        self.frame_width = frame_width
        self.frame_height = frame_height

        # Perspektif için referans çizgileri (görsel)
        self.line1_y = int(frame_height * 0.35)
        self.line2_y = int(frame_height * 0.65)
        self.pixel_distance = self.line2_y - self.line1_y
        self.meters_per_pixel = real_distance_meters / self.pixel_distance

        self.history = defaultdict(list)
        self.smooth_speeds = {}

        print(f"✅ SpeedCalculator hazır (Frame-to-Frame + Perspektif Düzeltme)")

    def update(self, vehicle_id: int, bbox: list, frame_number: int) -> float:
        x, y, w, h = bbox
        
        # Araç merkezi
        cx = x + w / 2
        cy = y + h / 2

        self.history[vehicle_id].append((frame_number, cx, cy))

        # Son 2 saniyelik geçmişi tut
        max_history = int(self.fps * 2)
        if len(self.history[vehicle_id]) > max_history:
            self.history[vehicle_id].pop(0)

        hist = self.history[vehicle_id]
        if len(hist) < 5:
            return 0.0

        first_frame, first_cx, first_cy = hist[0]
        last_frame, last_cx, last_cy = hist[-1]

        frame_diff = last_frame - first_frame
        if frame_diff <= 0:
            return 0.0

        # Pixel hareketi (2D mesafe)
        pixel_diff = np.sqrt(
            (last_cx - first_cx) ** 2 +
            (last_cy - first_cy) ** 2
        )

        # Perspektif düzeltmesi
        # Araç ekranın ortasında mı yoksa altında mı?
        # cy ne kadar büyükse (alta yakın) o kadar küçük faktör uygula
        normalized_y = cy / self.frame_height  # 0 = üst, 1 = alt
        
        # Düzeltme faktörü: üstte 1.0, altta 0.3
        perspective_factor = 1.0 - (normalized_y * 0.7)
        perspective_factor = max(0.2, perspective_factor)  # En az 0.2

        # Mesafe hesapla
        distance_meters = pixel_diff * self.meters_per_pixel * perspective_factor

        time_seconds = frame_diff / self.fps
        if time_seconds <= 0:
            return 0.0

        speed_kmh = (distance_meters / time_seconds) * 3.6

        # 2 km/h altı = durgun
        if speed_kmh < 1:
            speed_kmh = 0.0
            self.smooth_speeds[vehicle_id] = 0.0

        # EMA smoothing
        if vehicle_id not in self.smooth_speeds:
            self.smooth_speeds[vehicle_id] = speed_kmh
        else:
            alpha = 0.7
            self.smooth_speeds[vehicle_id] = (
                alpha * speed_kmh +
                (1 - alpha) * self.smooth_speeds[vehicle_id]
            )

        return round(self.smooth_speeds[vehicle_id], 1)

    def get_color(self, speed: float) -> tuple:
        return (0, 255, 0)

    def draw_lines(self, frame: np.ndarray) -> np.ndarray:
        return frame