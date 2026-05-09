import cv2
import os
import uuid
import threading
import subprocess
from flask import Flask, request, jsonify
from flask_cors import CORS
from collections import Counter
from modules.vehicle_detector import VehicleDetector
from modules.plate_detector import PlateDetector
from modules.plate_reader import PlateReader
from modules.speed_calculator import SpeedCalculator

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

jobs = {}

print("🔄 Modeller yükleniyor...")
vehicle_detector = VehicleDetector(model_path='models/yolov8m.pt', conf_threshold=0.15)
plate_detector = PlateDetector(model_path='models/best.pt', conf_threshold=0.5)
plate_reader = PlateReader()
print("✅ Modeller hazır!")


def process_video(job_id: str, video_path: str):
    processed_filename = f"processed_{job_id}.mp4"
    processed_path = os.path.join(UPLOAD_FOLDER, processed_filename)

    jobs[job_id] = {
        'status': 'processing',
        'progress': 0,
        'vehicles': {},
        'total_vehicles': 0,
        'total_plates': 0,
        'violations': 0,
        'error': None,
        'processed_file_path': None
    }

    try:
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

        # ffmpeg ile H264 video yaz
        ffmpeg_cmd = [
            'ffmpeg', '-y',
            '-f', 'rawvideo',
            '-vcodec', 'rawvideo',
            '-s', '1080x720',
            '-pix_fmt', 'bgr24',
            '-r', str(fps),
            '-i', 'pipe:0',
            '-vcodec', 'libx264',
            '-pix_fmt', 'yuv420p',
            '-preset', 'fast',
            processed_path
        ]
        out = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)

        speed_calculator = SpeedCalculator(
            fps=fps,
            frame_height=720,
            frame_width=1080,
            real_distance_meters=10.0
        )

        vehicle_plates = {}
        vehicle_bboxes = {}
        vehicle_plate_votes = {}
        vehicle_speeds = {}
        vehicle_types = {}
        frame_count = 0

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            frame = cv2.resize(frame, (1080, 720))
            frame_count += 1
            h, w = frame.shape[:2]

            jobs[job_id]['progress'] = int((frame_count / total_frames) * 100)

            # 1️⃣ Araç tespiti
            try:
                vehicle_detections = vehicle_detector.detect(frame, track=True)
            except Exception:
                vehicle_detections = []

            for v_det in vehicle_detections:
                x, y, bw, bh = v_det['bbox']
                v_id = v_det.get('track_id')

                if v_id is None:
                     v_id = f"?{x}"

                vehicle_types[v_id] = v_det.get('class_name', 'vehicle')

                x1, y1 = max(0, x), max(0, y)
                x2, y2 = min(w, x + bw), min(h, y + bh)


                vehicle_crop = frame[y1:y2, x1:x2]
                if vehicle_crop.size == 0:
                    continue

                vehicle_h = y2 - y1

                # 2️⃣ Plaka tespiti
                plate_box = None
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

                        plate_box = (x1 + px, y1 + py, x1 + px2, y1 + py2)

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

                # 4️⃣ Hız hesapla
                speed = speed_calculator.update(v_id, v_det['bbox'], frame_count)
                if speed > 0:
                    vehicle_speeds[v_id] = speed

                # 5️⃣ Annotation çiz
                cur_speed = vehicle_speeds.get(v_id, 0)
                vehicle_type = vehicle_types.get(v_id, 'vehicle')

                # Araç kutusu (yeşil)
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)

                # Plaka kutusu (kırmızı)
                if plate_box:
                    cv2.rectangle(frame,
                        (plate_box[0], plate_box[1]),
                        (plate_box[2], plate_box[3]),
                        (0, 0, 255), 2)

                # Label: ID + araç türü + hız + plaka
                display_text = f"ID:{v_id} {vehicle_type}"
                if cur_speed > 0:
                    display_text += f" {cur_speed}km/h"
                if v_id in vehicle_plates:
                    display_text += f" | {vehicle_plates[v_id]}"

                (tw, th_text), _ = cv2.getTextSize(
                    display_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2
                )
                cv2.rectangle(
                    frame,
                    (x1, y1 - th_text - 10),
                    (x1 + tw + 6, y1),
                    (0, 255, 0), -1
                )
                cv2.putText(
                    frame, display_text,
                    (x1 + 3, y1 - 5),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6, (0, 0, 0), 2
                )

            # Frame bilgisi
            info = f"Frame:{frame_count}/{total_frames} | Arac:{len(vehicle_detections)} | Plaka:{len(vehicle_plates)}"
            cv2.rectangle(frame, (0, 0), (750, 40), (0, 0, 0), -1)
            cv2.putText(frame, info, (10, 28),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

            # Frame'i ffmpeg'e yaz
            out.stdin.write(frame.tobytes())

            # Her 30 frame'de güncelle
            if frame_count % 30 == 0:
                vehicles_data = {}
                for vid in set(list(vehicle_plates.keys()) + list(vehicle_speeds.keys())):
                    vehicles_data[str(vid)] = {
                        'plate': vehicle_plates.get(vid, None),
                        'speed': vehicle_speeds.get(vid, 0.0),
                        'type': vehicle_types.get(vid, 'vehicle')
                    }

                violations = sum(1 for s in vehicle_speeds.values() if s > 80)

                jobs[job_id]['vehicles'] = vehicles_data
                jobs[job_id]['total_vehicles'] = len(vehicles_data)
                jobs[job_id]['total_plates'] = len(vehicle_plates)
                jobs[job_id]['violations'] = violations

        cap.release()
        out.stdin.close()
        out.wait()

        # Final sonuçlar
        vehicles_data = {}
        for vid in set(list(vehicle_plates.keys()) + list(vehicle_speeds.keys())):
            vehicles_data[str(vid)] = {
                'plate': vehicle_plates.get(vid, None),
                'speed': vehicle_speeds.get(vid, 0.0),
                'type': vehicle_types.get(vid, 'vehicle')
            }

        violations = sum(1 for s in vehicle_speeds.values() if s > 80)

        jobs[job_id].update({
            'status': 'completed',
            'progress': 100,
            'vehicles': vehicles_data,
            'total_vehicles': len(vehicles_data),
            'total_plates': len(vehicle_plates),
            'violations': violations,
            'processed_file_path': processed_path
        })

        print(f"✅ Job {job_id} tamamlandı! Video: {processed_path}")

    except Exception as e:
        jobs[job_id]['status'] = 'error'
        jobs[job_id]['error'] = str(e)
        print(f"❌ Job {job_id} hatası: {e}")
        try:
            out.stdin.close()
            out.wait()
        except:
            pass


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'Trafik Yönetim Sistemi çalışıyor'})


@app.route('/api/process', methods=['POST'])
def process():
    if 'video' not in request.files:
        return jsonify({'error': 'Video dosyası gerekli'}), 400

    video_file = request.files['video']

    if video_file.filename == '':
        return jsonify({'error': 'Dosya seçilmedi'}), 400

    job_id = str(uuid.uuid4())[:8]
    filename = f"{job_id}_{video_file.filename}"
    video_path = os.path.join(UPLOAD_FOLDER, filename)
    video_file.save(video_path)

    thread = threading.Thread(target=process_video, args=(job_id, video_path))
    thread.daemon = True
    thread.start()

    return jsonify({'job_id': job_id, 'message': 'Video işleme başladı'})


@app.route('/api/status/<job_id>', methods=['GET'])
def status(job_id):
    if job_id not in jobs:
        return jsonify({'error': 'Job bulunamadı'}), 404
    return jsonify(jobs[job_id])


@app.route('/api/results/<job_id>', methods=['GET'])
def results(job_id):
    if job_id not in jobs:
        return jsonify({'error': 'Job bulunamadı'}), 404
    if jobs[job_id]['status'] != 'completed':
        return jsonify({'error': 'İşlem henüz tamamlanmadı'}), 400
    return jsonify(jobs[job_id])


@app.route('/api/videos', methods=['GET'])
def get_videos():
    video_list = []
    for job_id, job_data in jobs.items():
        video_list.append({
            'id': job_id,
            'name': f'video_{job_id}.mp4',
            'status': 'PROCESSING' if job_data['status'] == 'processing' else job_data['status'].upper(),
            'detections': job_data.get('total_vehicles', 0),
            'plates': job_data.get('total_plates', 0),
            'violations': job_data.get('violations', 0),
            'progress': job_data.get('progress', 0),
        })
    return jsonify(video_list)


if __name__ == '__main__':
    print("\n🚀 Flask API başlatılıyor...")
    print("   URL: http://localhost:5000\n")
    app.run(host='0.0.0.0', port=5000, debug=False)