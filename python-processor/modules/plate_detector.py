from ultralytics import YOLO
from typing import List, Dict
import numpy as np

class PlateDetector:
    """
    YOLO ile plaka tespiti.
    Custom trained model kullanır (best.pt).
    """
    
    def __init__(self, model_path: str = "models/best.pt", conf_threshold: float = 0.5):
        """
        Args:
            model_path: Custom YOLO plaka modeli
            conf_threshold: Minimum güven skoru
        """
        print(f"🔄 Plaka detection modeli yükleniyor: {model_path}")
        self.model = YOLO(model_path)
        self.conf_threshold = conf_threshold
        print("✅ Plaka detector hazır")
        
    def detect(self, vehicle_crop: np.ndarray) -> List[Dict]:
        """
        Araç crop'undan plaka tespit et.
        
        Args:
            vehicle_crop: Araç görüntüsü (crop edilmiş)
            
        Returns:
            List of plate detections:
            [
                {
                    'bbox': [x, y, width, height],
                    'confidence': 0.85
                },
                ...
            ]
        """
        results = self.model.predict(
            vehicle_crop,
            conf=self.conf_threshold,
            verbose=False
        )
        
        detections = []
        
        if len(results) > 0:
            result = results[0]
            boxes = result.boxes
            
            for i in range(len(boxes)):
                # Bounding box
                xyxy = boxes.xyxy[i].cpu().numpy()
                x1, y1, x2, y2 = xyxy
                
                # xywh formatına çevir
                x = int(x1)
                y = int(y1)
                w = int(x2 - x1)
                h = int(y2 - y1)
                
                confidence = float(boxes.conf[i].cpu().numpy())
                
                detection = {
                    'bbox': [x, y, w, h],
                    'confidence': confidence
                }
                
                detections.append(detection)
        
        return detections