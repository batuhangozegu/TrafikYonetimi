# 🚗 Trafik Yönetim Sistemi

Yapay zeka destekli bir trafik izleme sistemi. Yüklenen trafik videoları üzerinde **araç tespiti**, **plaka okuma** ve **hız hesaplama** işlemlerini gerçek zamanlı olarak gerçekleştirir.

## 📋 İçindekiler

- [Sistem Mimarisi](#sistem-mimarisi)
- [Gereksinimler](#gereksinimler)
- [Kurulum](#kurulum)
  - [1. Python İşlemci](#1-python-işlemci)
  - [2. Spring Boot Backend](#2-spring-boot-backend)
  - [3. React Frontend](#3-react-frontend)
- [Çalıştırma](#çalıştırma)
- [Kullanım](#kullanım)
- [Proje Yapısı](#proje-yapısı)
- [Kullanılan Teknolojiler](#kullanılan-teknolojiler)

---

## Sistem Mimarisi

```
React (port 3000) ←→ Spring Boot (port 8080) ←→ Python Flask (port 5000)
                              ↕
                       H2 Veritabanı
```

- **Frontend (React/Vite):** Video yükleme ve görüntüleme arayüzü
- **Backend (Spring Boot):** API koordinasyonu, veritabanı yönetimi, iş takibi
- **Python İşlemci (Flask):** YOLOv8 ile görüntü analizi, plaka OCR, hız hesaplama

---

## Gereksinimler

| Bileşen | Gerekli Versiyon | İndirme |
|---------|-----------------|---------|
| **Java JDK** | 17 veya üzeri | https://adoptium.net |
| **Maven** | 3.8 veya üzeri | https://maven.apache.org |
| **Python** | 3.9 – 3.12 | https://python.org/downloads |
| **Node.js** | 18 veya üzeri | https://nodejs.org |
| **npm** | 9 veya üzeri | Node.js ile birlikte gelir |
| **ffmpeg** | herhangi | https://ffmpeg.org/download.html |

---

### ☕ Java JDK 17+ Kurulumu

**Windows:**
1. https://adoptium.net adresine gidin (Eclipse Temurin önerilir)
2. **Java 17 (LTS)** → Windows x64 → `.msi` indir ve kur
3. Kurulum sırasında "Add to PATH" ve "Set JAVA_HOME" seçeneklerini işaretleyin
4. Doğrulama: `java -version` → `openjdk 17.x.x` görünmeli

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install openjdk-17-jdk -y
java -version
```

**Linux (Arch):**
```bash
sudo pacman -S jdk17-openjdk
```

**macOS:**
```bash
brew install openjdk@17
echo 'export PATH="/opt/homebrew/opt/openjdk@17/bin:$PATH"' >> ~/.zshrc
```

---

### 📦 Maven 3.8+ Kurulumu

> **Not:** IntelliJ IDEA kullanıyorsanız Maven yerleşik gelir, ayrıca kurmanıza gerek yok.

**Windows:**
1. https://maven.apache.org/download.cgi adresinden `Binary zip archive` indir
2. `C:\maven` gibi bir klasöre çıkar
3. Ortam değişkenlerine ekle:
   - `MAVEN_HOME` = `C:\maven`
   - `Path`'e `C:\maven\bin` ekle
4. Doğrulama: `mvn -version`

**Linux (Ubuntu/Debian):**
```bash
sudo apt install maven -y
mvn -version
```

**macOS:**
```bash
brew install maven
```

---

### 🐍 Python 3.9–3.12 Kurulumu

**Windows:**
1. https://python.org/downloads adresinden Python **3.10** veya **3.11** indirin (3.12 önerilir)
2. Kurulum sırasında **"Add Python to PATH"** kutucuğunu mutlaka işaretleyin
3. Doğrulama: `python --version`

> ⚠️ Python **3.13** ile bazı kütüphaneler (ultralytics, torch) henüz tam uyumlu olmayabilir. **3.10 veya 3.11** kullanmanız önerilir.

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip -y
python3.11 --version
```

**macOS:**
```bash
brew install python@3.11
```

---

### 🟢 Node.js 18+ Kurulumu

**Windows / macOS:**
1. https://nodejs.org adresinden **LTS (Long Term Support)** sürümü indirin (şu an 20.x LTS)
2. Kurulumu çalıştırın — npm otomatik yüklenir
3. Doğrulama:
```bash
node --version   # v20.x.x görünmeli
npm --version    # 9.x veya üzeri
```

**Linux (Ubuntu/Debian):**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install nodejs -y
node --version
```

**Linux (Arch):**
```bash
sudo pacman -S nodejs npm
```


### ffmpeg kurulumu

**Linux (Ubuntu/Debian):**
```bash
sudo apt update && sudo apt install ffmpeg -y
```

**Linux (Arch):**
```bash
sudo pacman -S ffmpeg
```

**Windows:**
1. https://ffmpeg.org/download.html adresine gidin
2. "Windows builds by BtbN" veya "gyan.dev" linkinden ZIP indirin
3. ZIP'i `C:\ffmpeg` gibi bir klasöre çıkarın
4. `C:\ffmpeg\bin` klasörünü sistem PATH'ine ekleyin:
   - Başlat → "Ortam Değişkenleri" → `Path` → Düzenle → Yeni → `C:\ffmpeg\bin`
5. Yeni bir CMD açıp `ffmpeg -version` ile doğrulayın

**macOS:**
```bash
brew install ffmpeg
```

---

## Kurulum

### 1. Python İşlemci

#### a) Sanal ortam oluştur ve aktif et

**Linux / macOS:**
```bash
cd python-processor
python3 -m venv venv
source venv/bin/activate
```

**Windows (CMD):**
```cmd
cd python-processor
python -m venv venv
venv\Scripts\activate
```

**Windows (PowerShell):**
```powershell
cd python-processor
python -m venv venv
.\venv\Scripts\Activate.ps1
```

#### b) Bağımlılıkları yükle
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

> `requirements.txt` içeriği:
> ```
> flask>=2.3.0
> flask-cors>=4.0.0
> ultralytics>=8.0.0
> opencv-python>=4.8.0
> numpy>=1.24.0
> fast-plate-ocr
> ```

> **Not:** GPU (NVIDIA CUDA) kullanmak istiyorsanız `torch`'u CUDA destekli versiyonla yükleyin:
> ```bash
> pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
> ```
> GPU yoksa PyTorch CPU versiyonu otomatik yüklenir.

#### c) YOLO modellerini yerleştir
```
python-processor/
└── models/
    ├── yolov8m.pt     ← Araç tespiti (COCO önceden eğitilmiş)
    └── best.pt        ← Plaka tespiti (custom eğitilmiş)
```

`yolov8m.pt` ilk çalıştırmada Ultralytics tarafından otomatik indirilir.  
`best.pt` dosyasını projeye dahil edin.

---

### 2. Spring Boot Backend

#### a) Bağımlılıkları indir ve derle
```bash
cd backend
mvn clean install -DskipTests
```

#### b) Yapılandırma (`src/main/resources/application.properties`)

Varsayılan ayarlar geliştirme için hazırdır (H2 in-memory benzeri dosya tabanlı veritabanı):

```properties
server.port=8080

# H2 Veritabanı (Geliştirme)
spring.datasource.url=jdbc:h2:file:./data/trafficdb;AUTO_SERVER=TRUE
spring.datasource.username=admin
spring.datasource.password=admin

# Dosya yükleme limiti (500MB)
spring.servlet.multipart.max-file-size=500MB
spring.servlet.multipart.max-request-size=500MB
```

> **PostgreSQL kullanmak isterseniz** `application.properties` dosyasını şu şekilde güncelleyin:
> ```properties
> spring.datasource.url=jdbc:postgresql://localhost:5432/trafikdb
> spring.datasource.username=postgres
> spring.datasource.password=sifreniz
> spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
> ```

---

### 3. React Frontend

#### a) Bağımlılıkları yükle
```bash
cd frontend
npm install
```

Yüklenen başlıca paketler:
| Paket | Açıklama |
|-------|---------|
| `react` / `react-dom` | UI kütüphanesi |
| `react-router-dom` | Sayfa yönlendirme |
| `axios` | HTTP istek yönetimi |
| `recharts` | Grafik bileşenleri |
| `react-hot-toast` | Bildirim mesajları |
| `lucide-react` | İkonlar |

---

## Çalıştırma

**3 terminal penceresi açın ve sırayla başlatın:**

### Terminal 1 — Python İşlemci
```bash
cd python-processor
source venv/bin/activate
python app.py
```
✅ `* Running on http://127.0.0.1:5000` mesajını görünce hazır.

---

### Terminal 2 — Spring Boot Backend
```bash
cd backend
mvn spring-boot:run
```
veya derlenmiş JAR ile:
```bash
java -jar target/monitoring-0.0.1-SNAPSHOT.jar
```
✅ `Tomcat started on port 8080` mesajını görünce hazır.

---

### Terminal 3 — React Frontend
```bash
cd frontend
npm run dev
```
✅ `Local: http://localhost:3000` mesajını görünce hazır.

---

### Tarayıcıda aç
```
http://localhost:3000
```

> **H2 Veritabanı Konsolu** (geliştirme amaçlı):
> ```
> http://localhost:8080/h2-console
> JDBC URL: jdbc:h2:file:./data/trafficdb
> Kullanıcı: admin  |  Şifre: admin
> ```

---

## Kullanım

1. **Video Yükle:** Ana sayfada "Video Yükle" alanına MP4/AVI/MOV formatında bir video sürükleyin (maks. 500 MB)
2. **İşlenmeyi Bekle:** Video listesinde durum "İşleniyor" olarak görünür; işlem tamamlanınca "Tamamlandı" olur
3. **Videoyu İzle:** Videoya tıklayın — üzerinde araç kutuları, ID, hız (km/h) ve plakalar gösterilir
4. **Plakaları İncele:** Sayfanın alt kısmındaki Plaka Galerisi'nden tespit edilen tüm plakaları görebilir, kopyalayabilirsiniz

---

## Proje Yapısı

```
TrafikYonetimi/
├── frontend/                    # React + Vite (port 3000)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard/       # Ana sayfa (video listesi + yükleme)
│   │   │   └── VideoDetail/     # Video detay + plaka galerisi
│   │   ├── App.tsx              # Yönlendirme
│   │   └── index.css            # Global stiller
│   └── package.json
│
├── backend/                     # Spring Boot (port 8080)
│   └── src/main/java/com/traffic/monitoring/
│       ├── controller/          # REST API endpoint'leri
│       ├── service/
│       │   ├── PythonService.java       # Python ile iletişim
│       │   ├── JobPollingService.java   # İşlem durumu takibi
│       │   └── VideoMetaDataService.java
│       ├── model/               # Veritabanı entity'leri
│       ├── repository/          # JPA repository'leri
│       └── dto/                 # Veri transfer nesneleri
│
├── python-processor/            # Flask + YOLO (port 5000)
│   ├── modules/
│   │   ├── vehicle_detector.py  # YOLOv8 araç tespiti
│   │   ├── plate_detector.py    # YOLO plaka tespiti
│   │   ├── plate_reader.py      # Fast-Plate-OCR
│   │   └── speed_calculator.py  # Hız hesaplama
│   ├── models/                  # YOLO model dosyaları (.pt)
│   ├── uploads/                 # Yüklenen ve işlenen videolar
│   └── app.py                   # Flask API
│
└── README.md
```

---

## Kullanılan Teknolojiler

### Görüntü İşleme (Python)
| Kütüphane | Versiyon | Kullanım |
|-----------|---------|---------|
| OpenCV | ≥ 4.8.0 | Frame okuma, yeniden boyutlandırma, annotation |
| Ultralytics YOLOv8 | ≥ 8.0.0 | Araç ve plaka tespiti, ByteTrack takibi |
| Fast-Plate-OCR | güncel | Plaka metni okuma (MobileViT-v2) |
| NumPy | ≥ 1.24.0 | Piksel hesaplamaları, hız analizi |
| Flask | güncel | REST API sunucusu |
| ffmpeg | sistem | İşlenmiş video H264 encode |

### Backend (Java)
| Teknoloji | Versiyon | Kullanım |
|-----------|---------|---------|
| Spring Boot | 4.0.6 | REST API, dependency injection |
| Spring Data JPA | - | Veritabanı erişimi |
| Hibernate | 7.2.x | ORM |
| H2 Database | 2.4.x | Geliştirme veritabanı |
| PostgreSQL | - | Üretim veritabanı (opsiyonel) |
| Lombok | 1.18.x | Boilerplate kod azaltma |
| Maven | 3.8+ | Build aracı |

### Frontend (JavaScript)
| Teknoloji | Kullanım |
|-----------|---------|
| React 18 | UI kütüphanesi |
| Vite | Build aracı / geliştirme sunucusu |
| React Router DOM | Sayfa yönlendirme |
| Axios | HTTP istekleri |
| Recharts | Grafikler |
| React Hot Toast | Bildirimler |

---

## API Endpoint'leri

| Method | URL | Açıklama |
|--------|-----|---------|
| `POST` | `/api/videos/upload` | Video yükle |
| `GET` | `/api/videos` | Tüm videoları listele |
| `GET` | `/api/videos/{id}` | Video detayı |
| `GET` | `/api/videos/{id}/stream` | Video stream |
| `GET` | `/api/videos/{id}/detections` | Tespit sonuçları |
| `GET` | `/api/videos/{id}/job-status` | İşlem durumu |

---

## Sık Karşılaşılan Sorunlar

**Port zaten kullanımda (8080) — Linux/macOS:**
```bash
lsof -ti:8080 | xargs kill -9
```

**Port zaten kullanımda (8080) — Windows (CMD, yönetici olarak):**
```cmd
netstat -ano | findstr :8080
taskkill /PID <PID_NUMARASI> /F
```

**Port zaten kullanımda (5000) — Linux/macOS:**
```bash
lsof -ti:5000 | xargs kill -9
```

**Port zaten kullanımda (5000) — Windows:**
```cmd
netstat -ano | findstr :5000
taskkill /PID <PID_NUMARASI> /F
```

**YOLO modeli bulunamadı:**
`python-processor/models/` klasörünün içinde `yolov8m.pt` ve `best.pt` dosyalarının olduğundan emin olun.

**Video tarayıcıda açılmıyor:**
ffmpeg'in kurulu olduğundan emin olun: `ffmpeg -version`

**Windows'ta `source venv/bin/activate` çalışmıyor:**
Windows'ta `venv\Scripts\activate` (CMD) veya `.\venv\Scripts\Activate.ps1` (PowerShell) kullanın.

**PowerShell'de `Activate.ps1` script çalıştırma hatası:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```