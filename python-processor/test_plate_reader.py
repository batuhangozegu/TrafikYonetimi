import cv2
import os
from fast_plate_ocr import LicensePlateRecognizer

# Model yükle
reader = LicensePlateRecognizer('global-plates-mobile-vit-v2-model')

# Debug klasöründeki plakaları test et
for f in sorted(os.listdir('debug_plates')):
    if not f.endswith('.jpg'):
        continue
    
    img = cv2.imread(f'debug_plates/{f}')
    if img is None:
        continue
    
    # Grayscale'e çevir (model 1 kanal istiyor)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    result = reader.run(gray)
    
    if result and result[0]:
        print(f"✅ {f} → {result[0]}")