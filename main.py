import cv2
import re
import easyocr
from ultralytics import YOLO

# --- OCR VE METİN TEMİZLEME SINIFI ---
class PlateReader:
    def __init__(self):
        print("EasyOCR yükleniyor...")
        self.reader = easyocr.Reader(['en'], gpu=False) # Sadece İngilizce bıraktık (Evrensel plakalar için)

    def clean_text(self, text):
        text = text.upper()
        # Sadece harf ve rakamları tut
        text = re.sub(r'[^A-Z0-9]', '', text)
        return text

    def read_plate(self, plate_image):
        # Plakayı Büyüt ve Netleştir (Okumayı kolaylaştırır)
        plate_image = cv2.resize(plate_image, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
        gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        gray = clahe.apply(gray)
        blur = cv2.GaussianBlur(gray, (3,3), 0)
        
        results = self.reader.readtext(blur)
        
        best_text = ""
        best_conf = 0.0
        
        for (bbox, text, prob) in results:
            cleaned_text = self.clean_text(text)
            # Evrensel plaka kuralı: 4 ile 8 karakter arası olmalı
            if 4 <= len(cleaned_text) <= 8 and prob > best_conf:
                best_text = cleaned_text
                best_conf = prob
                
        if best_text:
            return best_text, best_conf
        return None, 0.0


# --- ANA UYGULAMA ---
def main_pipeline(video_path):
    print("Sistem başlatılıyor...")
    vehicle_model = YOLO('yolov8n.pt') # Araçları bulacak hafif model
    plate_model = YOLO('models/best.pt') # SENİN EĞİTTİĞİN YENİ MODEL
    plate_reader = PlateReader() 

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print("Hata: Video okunamadı!")
        return

    vehicle_plates = {} # Okunan plakaları ID'si ile aklında tutacak
    frame_count = 0

    print("Video işleniyor... Çıkmak için 'q' tuşuna basın.")

    while True:
        ret, frame = cap.read()
        if not ret: break
        
        frame = cv2.resize(frame, (1080, 720))
        frame_count += 1

        # 1. Araçları Takip Et
        vehicle_results = vehicle_model.track(frame, classes=[2, 3, 5, 7], conf=0.25, persist=True, tracker="bytetrack.yaml", verbose=False)

        for result in vehicle_results:
            if result.boxes.id is None: continue

            for box, track_id in zip(result.boxes, result.boxes.id):
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                v_id = int(track_id)

                # Araç sınırlarını kontrol et ve kırp
                h, w = frame.shape[:2]
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w, x2), min(h, y2)
                
                vehicle_crop = frame[y1:y2, x1:x2]
                if vehicle_crop.size == 0: continue
                vehicle_h = y2 - y1

                # 2. Plaka Tespiti (Sadece araç kameraya yaklaştıysa ve 3 karede bir yap)
                if y2 > (h * 0.4) and frame_count % 3 == 0:
                    plate_results = plate_model.predict(vehicle_crop, conf=0.5, verbose=False)
                    
                    for p_result in plate_results:
                        for p_box in p_result.boxes:
                            px1, py1, px2, py2 = map(int, p_box.xyxy[0])
                            
                            # Plaka aracın üst kısmındaysa atla (Tavan yazısı vb. koruması)
                            if py1 < (vehicle_h * 0.4): continue

                            px1, py1 = max(0, px1), max(0, py1)
                            px2, py2 = min(vehicle_crop.shape[1], px2), min(vehicle_crop.shape[0], py2)
                            plate_crop = vehicle_crop[py1:py2, px1:px2]
                            
                            if plate_crop.size == 0: continue

                            # 3. Kırpılan Plakayı Oku
                            plate_text, conf = plate_reader.read_plate(plate_crop)
                            if plate_text:
                                vehicle_plates[v_id] = plate_text # Bulursan hafızaya kaydet
                            
                            # Plakanın etrafına kırmızı kutu çiz
                            cv2.rectangle(frame, (x1+px1, y1+py1), (x1+px2, y1+py2), (0, 0, 255), 2)

                # 4. Ekrana Çizim Yapma
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2) # Araç kutusu
                
                # Sadece ID ve okunduysa Plakayı yaz
                display_text = f"ID: {v_id}"
                if v_id in vehicle_plates:
                    display_text += f" | {vehicle_plates[v_id]}"
                    
                (tw, th), _ = cv2.getTextSize(display_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
                cv2.rectangle(frame, (x1, y1 - th - 10), (x1 + tw, y1), (0, 0, 0), -1)
                
                # Plaka okunduysa yazı yeşil, okunmadıysa beyaz olsun
                text_color = (0, 255, 0) if v_id in vehicle_plates else (255, 255, 255)
                cv2.putText(frame, display_text, (x1, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.6, text_color, 2)

        cv2.imshow("Plaka Tanima Sistemi", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'): break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == '__main__':
    # Buraya yeni indirdiğin otoyol videosunun adını yaz
    main_pipeline('test_video7.mp4')