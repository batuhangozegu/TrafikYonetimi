import requests

print("🚀 Test başlıyor...")

try:
    # Health check
    health = requests.get('http://localhost:5000/api/health')
    print(f"✅ API çalışıyor: {health.json()}")
except Exception as e:
    print(f"❌ API'ye bağlanılamadı: {e}")
    print("   app.py çalışıyor mu? Kontrol et!")
    exit()

# Video gönder
print("\n📹 Video gönderiliyor...")
try:
    with open('test_videos/test_video4.mp4', 'rb') as f:
        response = requests.post(
            'http://localhost:5000/api/process',
            files={'video': f}
        )
    
    print(f"✅ Yanıt: {response.json()}")
    job_id = response.json()['job_id']
    print(f"📋 Job ID: {job_id}")

except Exception as e:
    print(f"❌ Hata: {e}")
    exit()

# Durumu kontrol et
import time
print("\n⏳ İşlem durumu kontrol ediliyor...")

while True:
    try:
        status = requests.get(
            f'http://localhost:5000/api/status/{job_id}'
        ).json()
        
        print(f"   Progress: {status['progress']}% | "
              f"Araç: {status['total_vehicles']} | "
              f"Plaka: {status['total_plates']} | "
              f"İhlal: {status['violations']}")
        
        if status['status'] == 'completed':
            print("\n🎉 Tamamlandı!")
            print(f"   Toplam araç: {status['total_vehicles']}")
            print(f"   Okunan plaka: {status['total_plates']}")
            print(f"   Hız ihlali: {status['violations']}")
            print("\n📝 Araç detayları:")
            for v_id, data in status['vehicles'].items():
                print(f"   ID:{v_id} | {data['type']} | "
                      f"Hız:{data['speed']}km/h | "
                      f"Plaka:{data['plate']}")
            break
        
        elif status['status'] == 'error':
            print(f"\n❌ Hata: {status['error']}")
            break
        
        time.sleep(3)
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        break