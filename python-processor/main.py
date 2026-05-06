import cv2
import os
from collections import Counter
from modules.vehicle_detector import VehicleDetector
from modules.plate_reader import PlateReader
from modules.plate_detector import PlateDetector

def main_pipeline(video_path):
    """
    Ana video işleme pipeline'ı.
    1. Araçları tespit et ve takip et (VehicleDetector + ByteTrack)
    2. Plakaları tespit et (PlateDetector - custom YOLO)
    3. Plakaları oku (PlateReader - EasyOCR)
    """
    print("🚀 Sistem başlatılıyor...")
    
    # Modelleri yükle
    vehicle_detector = VehicleDetector(
        model_path='yolov8m.pt', 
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
    
    # Video bilgileri
    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    print(f"📹 Video: {width}x{height}, {fps:.1f} FPS, {total_frames} frames")
    print("\n✅ İşleme başladı. Çıkmak için 'q' tuşuna basın.\n")
    
    # Okunan plakaları sakla (vehicle_id: plate_text)
    vehicle_plates = {}
    vehicle_plate_votes = {}
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        # Frame'i resize et (performans için)
        frame = cv2.resize(frame, (1080, 720))
        frame_count += 1
        h, w = frame.shape[:2]
        
        # 1️⃣ Araçları tespit et ve takip et
        vehicle_detections = vehicle_detector.detect(frame, track=True)
        
        for v_det in vehicle_detections:
            x, y, w_box, h_box = v_det['bbox']
            v_id = v_det.get('track_id')
            
            if v_id is None:
                continue  # Track ID yoksa atla
            
            # Sınırları kontrol et
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(w, x + w_box), min(h, y + h_box)
            
            # Araç crop
            vehicle_crop = frame[y1:y2, x1:x2]
            if vehicle_crop.size == 0:
                continue
            
            vehicle_h = y2 - y1
            
            # 2️⃣ Plaka tespiti (sadece yakın araçlarda + 3 karede bir)
            if y2 > (h * 0.4) and frame_count % 3 == 0:
                plate_detections = plate_detector.detect(vehicle_crop)
                
                for p_det in plate_detections:
                    px, py, pw, ph = p_det['bbox']
                    px2, py2 = px + pw, py + ph
                    
                    # Plaka aracın üst %40'ında ise atla (tavan yazısı)
                    if py < (vehicle_h * 0.4):
                        continue
                    
                    # Sınırları kontrol et
                    px, py = max(0, px), max(0, py)
                    px2 = min(vehicle_crop.shape[1], px2)
                    py2 = min(vehicle_crop.shape[0], py2)
                    
                    # Plaka crop
                    plate_crop = vehicle_crop[py:py2, px:px2]
                    if plate_crop.size == 0:
                        continue

                    os.makedirs('debug_plates', exist_ok=True)
                    cv2.imwrite(f'debug_plates/plate_{v_id}_{frame_count}.jpg', plate_crop)
                    # 3️⃣ Plakayı oku
                    plate_text, conf = plate_reader.read_plate(plate_crop)
                    
                    if plate_text:
                        if v_id not in vehicle_plate_votes:
                            vehicle_plate_votes[v_id] = []
                        vehicle_plate_votes[v_id].append(plate_text)

                        if len(vehicle_plate_votes[v_id]) >= 3:
                            most_common = Counter(vehicle_plate_votes[v_id]).most_common(1)[0][0]
                            vehicle_plates[v_id] = most_common
                            print(f"✅ Plaka okundu: {most_common} (ID: {v_id})")
                    # Plaka bbox'ını çiz (kırmızı)
                    cv2.rectangle(
                        frame,
                        (x1 + px, y1 + py),
                        (x1 + px2, y1 + py2),
                        (0, 0, 255),
                        2
                    )
            
            # 4️⃣ Araç bbox'ını çiz (yeşil)
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
            
            # Label oluştur
            display_text = f"ID: {v_id}"
            if v_id in vehicle_plates:
                display_text += f" | {vehicle_plates[v_id]}"
            
            # Label arka planı
            (tw, th), _ = cv2.getTextSize(
                display_text,
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                2
            )
            cv2.rectangle(
                frame,
                (x1, y1 - th - 10),
                (x1 + tw, y1),
                (0, 0, 0),
                -1
            )
            
            # Yazı rengi (plaka varsa yeşil, yoksa beyaz)
            text_color = (0, 255, 0) if v_id in vehicle_plates else (255, 255, 255)
            
            cv2.putText(
                frame,
                display_text,
                (x1, y1 - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                text_color,
                2
            )
        
        # Frame bilgisi
        cv2.putText(
            frame,
            f"Frame: {frame_count}/{total_frames} | Arac: {len(vehicle_detections)}",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 255, 255),
            2
        )
        
        # Göster
        cv2.imshow("Plaka Tanima Sistemi", frame)
        
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break
    
    cap.release()
    cv2.destroyAllWindows()
    
    print(f"\n✅ İşlem tamamlandı!")
    print(f"📊 Toplam tespit edilen araç: {len(vehicle_plates)}")
    print(f"📝 Okunan plakalar: {list(vehicle_plates.values())}")


if __name__ == '__main__':
    video_path = '/home/bgozegu/Masaüstü/TrafikYonetimi/python-processor/test_videos/test_video4.mp4'
    main_pipeline(video_path)
