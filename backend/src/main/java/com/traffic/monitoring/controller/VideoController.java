package com.traffic.monitoring.controller;

import com.traffic.monitoring.dto.VideoMetaDataDTO;
import com.traffic.monitoring.dto.VideoUploadResponse;
import com.traffic.monitoring.mapper.VideoMetadataMapper;
import com.traffic.monitoring.model.VideoMetaData;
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
import java.util.UUID;

@RestController
@RequestMapping("/api/videos")
@RequiredArgsConstructor
public class VideoController {
    
    private final VideoMetaDataService videoMetaDataService;
    private final VideoMetadataMapper videoMetadataMapper;
    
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
        VideoMetaData.ProcessingStatus processingStatus = VideoMetaData.ProcessingStatus.valueOf(status.toUpperCase());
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
            
           
            VideoMetaData videoMetaData = new VideoMetaData();
            videoMetaData.setVideoId(videoId);
            videoMetaData.setOriginalFilename(originalFilename);
            videoMetaData.setFilePath(filePath.toString());
            videoMetaData.setStatus(VideoMetaData.ProcessingStatus.UPLOADED);
            
            videoMetaDataService.saveVideoMetadata(videoMetaData);
            
     
            VideoUploadResponse response = new VideoUploadResponse(
                videoId,
                "Video uploaded successfully",
                originalFilename,
                file.getSize()
            );
            
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
            
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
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