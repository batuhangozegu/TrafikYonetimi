import cv2
import numpy as np
import math
from ultralytics import YOLO

class SpeedCalculator:
    def __init__(self, src_points, fps, real_world_distance_m=30.0):
        self.fps = fps
        self.track_history = {} # Araçların geçmiş konumlarını tutar
        
        # 1. Kuş Bakışı (Perspective Transform) Matrisini Hazırlama
        pts_src = np.array(src_points, dtype=np.float32)
        
        # Hedef dikdörtgen (Kuş bakışı görüntünün sanal pikselleri)
        width, height = 200, 600 
        pts_dst = np.array([[0, 0], [width, 0], [width, height], [0, height]], dtype=np.float32)
        
        # Dönüşüm matrisini oluştur
        self.matrix = cv2.getPerspectiveTransform(pts_src, pts_dst)
        
        # Piksel / Metre kalibrasyonu
        self.pixel_per_meter = height / real_world_distance_m

    def transform_point(self, x, y):
        # Kameradaki (x, y) noktasını, kuş bakışı haritadaki yerine çevirir
        p = np.array([[[x, y]]], dtype=np.float32)
        p_transformed = cv2.perspectiveTransform(p, self.matrix)
        return p_transformed[0][0][0], p_transformed[0][0][1]

    def calculate_speed(self, vehicle_id, bottom_center, current_frame):
        # Sadece aracın yola değdiği alt noktayı (y2) baz alıyoruz
        x, y = bottom_center
        tx, ty = self.transform_point(x, y)

        if vehicle_id not in self.track_history:
            self.track_history[vehicle_id] = []

        self.track_history[vehicle_id].append((tx, ty, current_frame))
        history = self.track_history[vehicle_id]

        # Sağlıklı bir hesaplama için en az 5 frame geçmiş veri birikmesini bekle
        if len(history) < 5:
            return None 

        # Son nokta ile 5 frame önceki nokta arasındaki farkı al (Hata payını düşürür)
        old_tx, old_ty, old_frame = history[-5]
        
        # Pisagor teoremi ile kuş bakışı piksel mesafesini bul
        dist_pixels = math.sqrt((tx - old_tx)**2 + (ty - old_ty)**2)
        
        # Pikseli metreye çevir
        dist_meters = dist_pixels / self.pixel_per_meter
        
        # Geçen süreyi saniye cinsinden bul
        time_seconds = (current_frame - old_frame) / self.fps
        if time_seconds <= 0:
            return None

        # V = x/t (m/s) -> km/h'ye çevirmek için 3.6 ile çarp
        speed_kmh = (dist_meters / time_seconds) * 3.6
        return int(speed_kmh)

def test_video_tracking_with_speed(video_path):
    print("Modeller yükleniyor...")
    vehicle_model = YOLO('yolov8x.pt') 
    plate_model = YOLO('models/best.pt') 

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"Hata: '{video_path}' videosu açılamadı!")
        return

    # FPS değerini otomatik çek (Zaman hesabı için)
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps == 0 or math.isnan(fps): fps = 30.0 # Hata durumunda varsayılan
    
    # Kullanıcının seçtiği 4 nokta
    src_points = [(451, 259), (521, 258), (1049, 719), (323, 719)]
    
    # Hız hesaplayıcıyı başlat
    speed_calc = SpeedCalculator(src_points, fps)
    
    frame_count = 0
    print("Video işleniyor... Çıkmak için 'q' tuşuna basın.")

    while True:
        ret, frame = cap.read()
        if not ret: break
        
        # Çözünürlüğü referans noktaları aldığımız boyuta sabitle
        frame = cv2.resize(frame, (1080, 720))
        frame_count += 1

        # Araç Takibi
        vehicle_results = vehicle_model.track(frame, classes=[2, 3, 5, 7], conf=0.15, imgsz=1280, iou=0.45, persist=True, tracker="bytetrack.yaml", verbose=False)

        # Referans çizgilerimizi (seçilen 4 nokta) ekrana çiz (Görsellik için)
        cv2.polylines(frame, [np.array(src_points)], isClosed=True, color=(255, 0, 0), thickness=2)

        for result in vehicle_results:
            if result.boxes.id is None: continue

            for box, track_id in zip(result.boxes, result.boxes.id):
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                v_id = int(track_id)

                h, w = frame.shape[:2]
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w, x2), min(h, y2)

                vehicle_crop = frame[y1:y2, x1:x2]
                if vehicle_crop.size == 0: continue
                vehicle_h = y2 - y1

                # --- HIZ HESAPLAMA ---
                # Arabanın yola değdiği nokta: Alt orta (Center X, Bottom Y)
                bottom_center = (int((x1 + x2) / 2), y2)
                speed = speed_calc.calculate_speed(v_id, bottom_center, frame_count)

                # Plaka Tespiti
                plate_results = plate_model.predict(vehicle_crop, conf=0.5, verbose=False)
                for p_result in plate_results:
                    for p_box in p_result.boxes:
                        px1, py1, px2, py2 = map(int, p_box.xyxy[0])
                        if py1 < (vehicle_h * 0.4): continue

                        px1, py1 = max(0, px1), max(0, py1)
                        px2, py2 = min(vehicle_crop.shape[1], px2), min(vehicle_crop.shape[0], py2)
                        if vehicle_crop[py1:py2, px1:px2].size == 0: continue

                        cv2.rectangle(frame, (x1+px1, y1+py1), (x1+px2, y1+py2), (0, 0, 255), 2)

                # Bilgileri Ekrana Yazdır
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                
                # Hem ID'yi hem de hesaplanabildiyse Hızı yazdır
                info_text = f"ID:{v_id}"
                if speed is not None:
                    info_text += f" {speed}km/h"
                    
                cv2.putText(frame, info_text, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)

        cv2.imshow("Trafik Takip ve Hiz Sistemi", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'): break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == '__main__':
    test_video_tracking_with_speed('test_video.mp4')