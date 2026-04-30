package com.traffic.monitoring.service;

import com.traffic.monitoring.model.VideoMetaData;
import com.traffic.monitoring.repository.VideoMetaDataRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VideoMetaDataService {
    
    private final VideoMetaDataRepository videoMetaDataRepository;
    
    public List<VideoMetaData> getAllVideos() {
        return videoMetaDataRepository.findAllByOrderByUploadDateDesc();
    }
    
    public VideoMetaData getVideoById(Long id) {
        return videoMetaDataRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Video bulunamadı"));
    }
    
    public VideoMetaData getVideoByVideoId(String videoId) {
        return videoMetaDataRepository.findByVideoId(videoId)
                .orElseThrow(() -> new RuntimeException("Video bulunamadı"));
    }
    
    public List<VideoMetaData> getVideosByStatus(VideoMetaData.ProcessingStatus status) {
        return videoMetaDataRepository.findByStatus(status);
    }
    
    @Transactional
    public VideoMetaData saveVideoMetadata(VideoMetaData videoMetadata) {
        if (videoMetadata.getVideoId() == null) {
            videoMetadata.setVideoId(UUID.randomUUID().toString());
        }
        return videoMetaDataRepository.save(videoMetadata);
    }
    
    @Transactional
    public VideoMetaData updateProcessingStatus(String videoId, VideoMetaData.ProcessingStatus status) {
        VideoMetaData video = getVideoByVideoId(videoId);
        video.setStatus(status);
        
        switch (status) {
            case PROCESSING:
                video.setProcessingStart(LocalDateTime.now());
                break;
            case COMPLETED:
            case FAILED:
                video.setProcessingEnd(LocalDateTime.now());
                break;
        }
        
        return videoMetaDataRepository.save(video);
    }
    
    @Transactional
    public VideoMetaData updateProcessedFilePath(String videoId, String processedFilePath) {
        VideoMetaData video = getVideoByVideoId(videoId);
        video.setProcessedFilePath(processedFilePath);
        return videoMetaDataRepository.save(video);
    }
    
    @Transactional
    public void deleteVideo(Long id) {
        videoMetaDataRepository.deleteById(id);
    }
    
    @Transactional
    public void deleteVideoByVideoId(String videoId) {
        VideoMetaData video = getVideoByVideoId(videoId);
        videoMetaDataRepository.delete(video);
    }
}