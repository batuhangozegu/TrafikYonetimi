package com.traffic.monitoring.service;

import com.traffic.monitoring.model.Detection;
import com.traffic.monitoring.model.VideoMetaData;
import com.traffic.monitoring.repository.DetectionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Spring Boot başladığında ve periyodik olarak Python servisini sorgular.
 * PROCESSING durumundaki tüm videoların job_id'lerine bakıp
 * tamamlananları COMPLETED olarak günceller ve Detection kayıtlarını DB'ye yazar.
 */
@Service
@RequiredArgsConstructor
public class JobPollingService {

    private final VideoMetaDataService videoMetaDataService;
    private final PythonService pythonService;
    private final DetectionRepository detectionRepository;

    /**
     * Her 10 saniyede bir PROCESSING videolarını kontrol et.
     */
    @Scheduled(fixedDelay = 10_000, initialDelay = 5_000)
    public void pollProcessingJobs() {
        List<VideoMetaData> processingVideos =
                videoMetaDataService.getVideosByStatus(VideoMetaData.ProcessingStatus.PROCESSING);

        for (VideoMetaData video : processingVideos) {
            if (video.getJobId() == null) continue;

            try {
                Map<?, ?> status = pythonService.getJobStatus(video.getJobId());
                String jobStatus = (String) status.get("status");

                if ("completed".equals(jobStatus)) {
                    // Özet sayıları kaydet
                    Object tvObj = status.get("total_vehicles");
                    Object tpObj = status.get("total_plates");

                    if (tvObj instanceof Number) video.setTotalVehicles(((Number) tvObj).intValue());
                    if (tpObj instanceof Number) video.setTotalPlates(((Number) tpObj).intValue());

                    // Bireysel araç tespitlerini kaydet
                    saveDetections(video, status);

                    video.setStatus(VideoMetaData.ProcessingStatus.COMPLETED);
                    videoMetaDataService.saveVideoMetadata(video);

                    System.out.println("✅ Video tamamlandı: " + video.getOriginalFilename()
                            + " | araç=" + video.getTotalVehicles()
                            + " plaka=" + video.getTotalPlates());

                } else if ("error".equals(jobStatus)) {
                    video.setStatus(VideoMetaData.ProcessingStatus.FAILED);
                    videoMetaDataService.saveVideoMetadata(video);
                    System.out.println("❌ Video işleme hatası: " + video.getOriginalFilename()
                            + " | " + status.get("error"));
                }

            } catch (Exception e) {
                // Python henüz hazır değil veya job bulunamadı — sessizce geç
                System.out.println("⚠️ Job durumu sorgulanamadı: " + video.getJobId()
                        + " (" + e.getMessage() + ")");
            }
        }
    }

    /**
     * Python'dan gelen vehicles map'ini Detection kayıtlarına çevirir.
     * {trackId: {plate, speed, type}} formatındaki veriyi işler.
     */
    @SuppressWarnings("unchecked")
    private void saveDetections(VideoMetaData video, Map<?, ?> pythonResult) {
        try {
            // Mevcut tespitleri temizle (yeniden işleme durumunda çakışmasın)
            detectionRepository.deleteByVideoId(video.getVideoId());

            Object vehiclesObj = pythonResult.get("vehicles");
            if (!(vehiclesObj instanceof Map)) return;

            Map<String, Object> vehicles = (Map<String, Object>) vehiclesObj;
            List<Detection> detections = new ArrayList<>();

            int frameCounter = 1;
            for (Map.Entry<String, Object> entry : vehicles.entrySet()) {
                if (!(entry.getValue() instanceof Map)) continue;
                Map<String, Object> vehicleData = (Map<String, Object>) entry.getValue();

                Detection d = new Detection();
                d.setVideoId(video.getVideoId());
                d.setFrameNumber(frameCounter * 25); // tahmini frame numarası
                d.setTimestamp((double) frameCounter);

                // Araç tipi
                Object typeObj = vehicleData.get("type");
                d.setVehicleType(typeObj != null ? typeObj.toString() : "vehicle");

                // Hız
                Object speedObj = vehicleData.get("speed");
                if (speedObj instanceof Number) {
                    d.setSpeedKmh(((Number) speedObj).doubleValue());
                } else {
                    d.setSpeedKmh(0.0);
                }

                // Plaka
                Object plateObj = vehicleData.get("plate");
                if (plateObj != null && !plateObj.toString().isBlank()) {
                    d.setPlateNumber(plateObj.toString());
                    d.setPlateConfidence(0.85);
                }

                d.setLaneNumber(1);
                d.setConfidence(0.9);
                d.setBboxX1(0); d.setBboxY1(0);
                d.setBboxX2(100); d.setBboxY2(100);

                detections.add(d);
                frameCounter++;
            }

            if (!detections.isEmpty()) {
                detectionRepository.saveAll(detections);
                System.out.println("💾 " + detections.size() + " tespit kaydedildi → videoId=" + video.getVideoId());
            }

        } catch (Exception e) {
            System.out.println("⚠️ Tespit kayıt hatası: " + e.getMessage());
        }
    }
}
