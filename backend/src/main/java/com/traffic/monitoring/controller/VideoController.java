package com.traffic.monitoring.controller;

import com.traffic.monitoring.dto.VideoMetaDataDTO;
import com.traffic.monitoring.dto.VideoUploadResponse;
import com.traffic.monitoring.mapper.VideoMetadataMapper;
import com.traffic.monitoring.model.VideoMetaData;
import com.traffic.monitoring.service.PythonService;
import com.traffic.monitoring.service.VideoMetaDataService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;


@RestController
@RequestMapping("/api/videos")
@RequiredArgsConstructor
public class VideoController {

    private final VideoMetaDataService videoMetaDataService;
    private final VideoMetadataMapper videoMetadataMapper;
    private final PythonService pythonService;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @GetMapping
    public ResponseEntity<List<VideoMetaDataDTO>> getAllVideos() {
        List<VideoMetaData> videos = videoMetaDataService.getAllVideos();
        List<VideoMetaDataDTO> dtos = videoMetadataMapper.toDTOList(videos);
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<VideoMetaDataDTO> getVideoById(@PathVariable Long id) {
        VideoMetaData video = videoMetaDataService.getVideoById(id);
        VideoMetaDataDTO dto = videoMetadataMapper.toDTO(video);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/by-video-id/{videoId}")
    public ResponseEntity<VideoMetaDataDTO> getVideoByVideoId(@PathVariable String videoId) {
        VideoMetaData video = videoMetaDataService.getVideoByVideoId(videoId);
        VideoMetaDataDTO dto = videoMetadataMapper.toDTO(video);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<VideoMetaDataDTO>> getVideosByStatus(@PathVariable String status) {
        VideoMetaData.ProcessingStatus processingStatus =
                VideoMetaData.ProcessingStatus.valueOf(status.toUpperCase());
        List<VideoMetaData> videos = videoMetaDataService.getVideosByStatus(processingStatus);
        List<VideoMetaDataDTO> dtos = videoMetadataMapper.toDTOList(videos);
        return ResponseEntity.ok(dtos);
    }

    @PostMapping("/upload")
    public ResponseEntity<VideoUploadResponse> uploadVideo(@RequestParam("file") MultipartFile file) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        try {
            File uploadDirectory = new File(uploadDir);
            if (!uploadDirectory.exists()) {
                uploadDirectory.mkdirs();
            }

            String videoId = UUID.randomUUID().toString();
            String originalFilename = file.getOriginalFilename();
            String fileExtension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String savedFilename = videoId + fileExtension;

            Path filePath = Paths.get(uploadDir, savedFilename);
            Files.write(filePath, file.getBytes());

            // DB'ye kaydet
            VideoMetaData videoMetaData = new VideoMetaData();
            videoMetaData.setVideoId(videoId);
            videoMetaData.setOriginalFilename(originalFilename);
            videoMetaData.setFilePath(filePath.toString());
            videoMetaData.setStatus(VideoMetaData.ProcessingStatus.PROCESSING);
            videoMetaDataService.saveVideoMetadata(videoMetaData);

            // Python'a arka planda gönder
            byte[] fileBytes = file.getBytes();
            String finalOriginalFilename = originalFilename;

            new Thread(() -> {
                try {
                    String jobId = pythonService.sendVideoToPython(fileBytes, finalOriginalFilename);
                    videoMetaData.setJobId(jobId);
                    videoMetaDataService.saveVideoMetadata(videoMetaData);
                } catch (Exception e) {
                    videoMetaData.setStatus(VideoMetaData.ProcessingStatus.FAILED);
                    videoMetaDataService.saveVideoMetadata(videoMetaData);
                }
            }).start();

            VideoUploadResponse response = new VideoUploadResponse(
                    videoId,
                    "Video uploaded and processing started",
                    originalFilename,
                    file.getSize()
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{videoId}/job-status")
    public ResponseEntity<?> getJobStatus(@PathVariable String videoId) {
        try {
            VideoMetaData video = videoMetaDataService.getVideoByVideoId(videoId);

            if (video.getJobId() == null) {
                return ResponseEntity.ok(Map.of(
                        "status", "processing",
                        "progress", 0,
                        "message", "Job henüz başlamadı"
                ));
            }

            Map<String, Object> status = pythonService.getJobStatus(video.getJobId());

            if ("completed".equals(status.get("status"))) {
                video.setStatus(VideoMetaData.ProcessingStatus.COMPLETED);
                video.setTotalVehicles((Integer) status.get("total_vehicles"));
                video.setTotalPlates((Integer) status.get("total_plates"));

                // İşlenmiş video dosya yolunu kaydet
                String processedPath = (String) status.get("processed_file_path");
                if (processedPath != null && !processedPath.isEmpty()) {
                    video.setProcessedFilePath(processedPath);
                }

                videoMetaDataService.saveVideoMetadata(video);
            } else if ("error".equals(status.get("status"))) {
                video.setStatus(VideoMetaData.ProcessingStatus.FAILED);
                videoMetaDataService.saveVideoMetadata(video);
            }

            return ResponseEntity.ok(status);

        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{videoId}/reprocess")
    public ResponseEntity<?> reprocessVideo(@PathVariable String videoId) {
        try {
            VideoMetaData video = videoMetaDataService.getVideoByVideoId(videoId);
            Path filePath = Paths.get(video.getFilePath());

            if (!Files.exists(filePath)) {
                return ResponseEntity.status(404).body(Map.of("error", "Dosya bulunamadı: " + filePath));
            }

            byte[] fileBytes = Files.readAllBytes(filePath);
            video.setStatus(VideoMetaData.ProcessingStatus.PROCESSING);
            videoMetaDataService.saveVideoMetadata(video);

            new Thread(() -> {
                try {
                    String jobId = pythonService.sendVideoToPython(fileBytes, video.getOriginalFilename());
                    video.setJobId(jobId);
                    videoMetaDataService.saveVideoMetadata(video);
                } catch (Exception e) {
                    video.setStatus(VideoMetaData.ProcessingStatus.FAILED);
                    videoMetaDataService.saveVideoMetadata(video);
                }
            }).start();

            return ResponseEntity.ok(Map.of("message", "Yeniden işleme başladı", "videoId", videoId));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{videoId}/stream")
    public ResponseEntity<Resource> streamVideo(@PathVariable String videoId) {
        try {
            VideoMetaData video = videoMetaDataService.getVideoByVideoId(videoId);

            // İşlenmiş video varsa onu öncelikli olarak döndür
            Path filePath = null;
            if (video.getProcessedFilePath() != null && !video.getProcessedFilePath().isEmpty()) {
                Path processedPath = Paths.get(video.getProcessedFilePath());
                // Eğer path absolute ve başka PC'den geldiyse fail olabilir, o yüzden exists check yapıyoruz.
                if (Files.exists(processedPath)) {
                    filePath = processedPath;
                }
            }

            // Fallback: DB'de yoksa veya absolute path çalışmadıysa, relative (her PC'de çalışan) yola bak
            if (filePath == null && video.getJobId() != null) {
                Path fallbackProcessedPath = Paths.get("../python-processor/uploads/processed_" + video.getJobId() + ".mp4");
                if (Files.exists(fallbackProcessedPath)) {
                    filePath = fallbackProcessedPath;
                } else {
                    // Eğer backend proje kök dizininde (Masaüstü/TrafikYonetimi) çalıştırılıyorsa diye alternatif path
                    Path altFallback = Paths.get("./python-processor/uploads/processed_" + video.getJobId() + ".mp4");
                    if (Files.exists(altFallback)) {
                        filePath = altFallback;
                    }
                }
            }

            // İşlenmiş video yoksa orijinal videoyu döndür
            if (filePath == null) {
                filePath = Paths.get(video.getFilePath());
            }

            if (!Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }
            Resource resource = new FileSystemResource(filePath.toFile());
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) contentType = "video/mp4";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + video.getOriginalFilename() + "\"")
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(resource);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVideo(@PathVariable Long id) {
        videoMetaDataService.deleteVideo(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{videoId}/status")
    public ResponseEntity<VideoMetaDataDTO> updateStatus(
            @PathVariable String videoId,
            @RequestParam String status) {

        VideoMetaData.ProcessingStatus processingStatus =
                VideoMetaData.ProcessingStatus.valueOf(status.toUpperCase());

        VideoMetaData updated = videoMetaDataService.updateProcessingStatus(videoId, processingStatus);
        VideoMetaDataDTO dto = videoMetadataMapper.toDTO(updated);

        return ResponseEntity.ok(dto);
    }
}