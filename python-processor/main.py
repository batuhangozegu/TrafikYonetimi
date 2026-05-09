import cv2
from collections import Counter
from modules.vehicle_detector import VehicleDetector
from modules.plate_reader import PlateReader
from modules.plate_detector import PlateDetector
from modules.speed_calculator import SpeedCalculator

def main_pipeline(video_path):
    print("🚀 Sistem başlatılıyor...")
    
    # Modelleri yükle
    vehicle_detector = VehicleDetector(
        model_path='models/yolov8m.pt',
        conf_threshold=0.25
    )
    plate_detector = PlateDetector(
        model_path='models/best.pt',
        conf_threshold=0.5
    )
    plate_reader = PlateReader()
    
    # Video aç
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"❌ Video açılamadı: {video_path}")
        return
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    print(f"📹 Video: {width}x{height}, {fps:.1f} FPS, {total_frames} frames")
    
    # Hız hesaplayıcı - otomatik çizgi
    speed_calculator = SpeedCalculator(
        fps=fps,
        frame_height=720,   # Resize sonrası yükseklik
        frame_width=1080,   # Resize sonrası genişlik
        real_distance_meters=10.0
    )
    
    vehicle_plates = {}
    vehicle_plate_votes = {}
    frame_count = 0
    
    cv2.namedWindow('Trafik Yonetim Sistemi', cv2.WINDOW_NORMAL)
    cv2.resizeWindow('Trafik Yonetim Sistemi', 1280, 720)
    
    print("\n✅ İşleme başladı! Çıkmak için 'q'\n")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        frame = cv2.resize(frame, (1080, 720))
        frame_count += 1
        h, w = frame.shape[:2]
        
        # 1️⃣ Araç tespiti + takip
        vehicle_detections = vehicle_detector.detect(frame, track=True)
        
        for v_det in vehicle_detections:
            x, y, bw, bh = v_det['bbox']
            v_id = v_det.get('track_id')
            
            if v_id is None:
                continue
            
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(w, x + bw), min(h, y + bh)
            
            vehicle_crop = frame[y1:y2, x1:x2]
            if vehicle_crop.size == 0:
                continue
            
            vehicle_h = y2 - y1
            
            # 2️⃣ Plaka tespiti
            if y2 > (h * 0.4) and frame_count % 3 == 0:
                plate_detections = plate_detector.detect(vehicle_crop)
                
                for p_det in plate_detections:
                    px, py, pw, ph = p_det['bbox']
                    px2, py2 = px + pw, py + ph
                    
                    if py < (vehicle_h * 0.4):
                        continue
                    
                    px, py = max(0, px), max(0, py)
                    px2 = min(vehicle_crop.shape[1], px2)
                    py2 = min(vehicle_crop.shape[0], py2)
                    
                    plate_crop = vehicle_crop[py:py2, px:px2]
                    if plate_crop.size == 0:
                        continue
                    
                    # 3️⃣ Plaka okuma
                    plate_text, conf = plate_reader.read_plate(plate_crop)
                    
                    if plate_text:
                        if v_id not in vehicle_plate_votes:
                            vehicle_plate_votes[v_id] = []
                        vehicle_plate_votes[v_id].append(plate_text)
                        
                        if len(vehicle_plate_votes[v_id]) >= 3:
                            most_common = Counter(
                                vehicle_plate_votes[v_id]
                            ).most_common(1)[0][0]
                            vehicle_plates[v_id] = most_common
                            print(f"✅ Plaka: {most_common} (ID:{v_id})")
                        
                        # Plaka kutusu
                        cv2.rectangle(
                            frame,
                            (x1 + px, y1 + py),
                            (x1 + px2, y1 + py2),
                            (0, 0, 255), 2
                        )
            
            # 4️⃣ Hız hesapla
            speed = speed_calculator.update(v_id, v_det['bbox'], frame_count)
            color = speed_calculator.get_color(speed)
            
            # Araç kutusu
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            
            # Label
            display_text = f"ID:{v_id}"
            if speed > 0:
                display_text += f" {speed}km/h"
            if v_id in vehicle_plates:
                display_text += f" | {vehicle_plates[v_id]}"
            
            (tw, th), _ = cv2.getTextSize(
                display_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2
            )
            cv2.rectangle(
                frame,
                (x1, y1 - th - 10),
                (x1 + tw + 6, y1),
                color, -1
            )
            cv2.putText(
                frame, display_text,
                (x1 + 3, y1 - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6, (0, 0, 0), 2
            )
        
        # 5️⃣ Sanal hatları çiz
        frame = speed_calculator.draw_lines(frame)
        
        # Frame bilgisi
        info = f"Frame:{frame_count}/{total_frames} | Arac:{len(vehicle_detections)} | Plaka:{len(vehicle_plates)}"
        cv2.rectangle(frame, (0, 0), (750, 40), (0, 0, 0), -1)
        cv2.putText(frame, info, (10, 28),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        cv2.imshow('Trafik Yonetim Sistemi', frame)
        
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break
    
    cap.release()
    cv2.destroyAllWindows()
    
    print(f"\n✅ Tamamlandı!")
    print(f"📊 Araç sayısı: {len(vehicle_plates)}")
    print(f"📝 Plakalar: {list(vehicle_plates.values())}")


if __name__ == '__main__':
    video_path = 'test_videos/test_video4.mp4'
    main_pipeline(video_path)