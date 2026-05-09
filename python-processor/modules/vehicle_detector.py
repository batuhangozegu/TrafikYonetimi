import cv2
import numpy as np
from ultralytics import YOLO
from typing import List, Dict

class VehicleDetector:
    """
    YOLOv8 ile optimize edilmiş araç tespiti ve takibi.
    """
    
    VEHICLE_CLASSES = {
        2: 'car',
        3: 'motorcycle', 
        5: 'bus',
        7: 'truck'
    }
    
    def __init__(self, model_path: str = "yolov8m.pt", conf_threshold: float = 0.3, iou_threshold: float = 0.03):
        print(f"🔄 YOLO modeli yükleniyor: {model_path}")
        
        self.model = YOLO(model_path)
        self.conf_threshold = conf_threshold
        self.iou_threshold = iou_threshold
        
        # GPU kontrolü ve FP16 (Yarı Hassasiyet) optimizasyonu
        self.device = 'cuda' if self.model.device.type == 'cuda' else 'cpu'
        self.half = self.device == 'cuda' 
        
        print(f"✅ YOLOv8 {self.device.upper()} üzerinde çalışıyor (FP16: {self.half})")
        
    def detect(self, frame: np.ndarray, track: bool = True) -> List[Dict]:
        # Performans ve doğruluk parametreleri
        inference_params = {
            "conf": self.conf_threshold,
            "iou": self.iou_threshold,
            "classes": list(self.VEHICLE_CLASSES.keys()),
            "verbose": False,
            "half": self.half,
            "imgsz": 640 # Kamera açısı çok genişse bunu 1280 yapabilirsin
        }

        # Bytetrack araç takibinde çok daha kararlıdır
        if track:
            results = self.model.track(frame, persist=True, tracker="bytetrack.yaml", **inference_params)
        else:
            results = self.model.predict(frame, **inference_params)
        
        detections = []
        
        if len(results) > 0 and len(results[0].boxes) > 0:
            boxes = results[0].boxes
            
            # Tensörleri topluca numpy'a al (Döngü içinde yapmaktan çok daha hızlıdır)
            xyxys = boxes.xyxy.cpu().numpy()
            clss = boxes.cls.cpu().numpy()
            confs = boxes.conf.cpu().numpy()
            
            track_ids = boxes.id.cpu().numpy() if track and boxes.id is not None else [None] * len(boxes)

            # Zip ile topluca dön
            for xyxy, cls, conf, track_id in zip(xyxys, clss, confs, track_ids):
                x1, y1, x2, y2 = map(int, xyxy)
                class_id = int(cls)
                
                detections.append({
                    'bbox': [x1, y1, x2 - x1, y2 - y1], # x, y, w, h formatı
                    'confidence': float(conf),
                    'class_id': class_id,
                    'class_name': self.VEHICLE_CLASSES.get(class_id, 'unknown'),
                    'track_id': int(track_id) if track_id is not None else None
                })
                
        return detections
        
    def draw_detections(self, frame: np.ndarray, detections: List[Dict], show_confidence: bool = True) -> np.ndarray:
        result = frame.copy()
        
        # Daha belirgin renkler (BGR formatı)
        colors = {
            'car': (255, 144, 30),        
            'truck': (0, 165, 255),      
            'bus': (128, 0, 128),        
            'motorcycle': (0, 0, 255),  
            'unknown': (128, 128, 128)   
        }
        
        for det in detections:
            x, y, w, h = det['bbox']
            class_name = det['class_name']
            
            color = colors.get(class_name, colors['unknown'])
            cv2.rectangle(result, (x, y), (x + w, y + h), color, 2)
            
            # ID ve Sınıf etiketi
            label = class_name.upper()
            if show_confidence:
                label += f" {det['confidence']:.2f}"
            if det.get('track_id') is not None:
                label = f" ID:{det['track_id']} {label}"
                
            # Dinamik etiket arka planı
            label_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(result, (x, y - label_size[1] - 8), (x + label_size[0] + 6, y), color, -1)
            cv2.putText(result, label, (x + 3, y - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
            
        # Toplam araç sayacı
        cv2.rectangle(result, (10, 10), (180, 50), (0, 0, 0), -1)
        cv2.putText(result, f"Arac: {len(detections)}", (15, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        return result