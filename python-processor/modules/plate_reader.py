import cv2
import numpy as np
from fast_plate_ocr import LicensePlateRecognizer
from collections import Counter

class PlateReader:

    def __init__(self, gpu=False):
        print("🔄 Fast-Plate-OCR yükleniyor...")
        self.reader = LicensePlateRecognizer('global-plates-mobile-vit-v2-model')
        print("✅ Fast-Plate-OCR hazır")

    def read_plate(self, plate_image):
        """
        Plaka görüntüsünden metin oku.

        Args:
            plate_image: Plaka crop'u (numpy array, BGR)

        Returns:
            (plate_text, confidence) tuple
            Okunamazsa (None, 0.0)
        """
        try:
            # Grayscale'e çevir
            if len(plate_image.shape) == 3:
                gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)
            else:
                gray = plate_image

            # Oku
            results = self.reader.run(gray)

            if results and results[0]:
                plate_text = results[0].plate
                if plate_text and len(plate_text) >= 4:
                    return plate_text, 0.85  # Fast-plate güven skoru vermez, sabit ver

            return None, 0.0

        except Exception as e:
            return None, 0.0
