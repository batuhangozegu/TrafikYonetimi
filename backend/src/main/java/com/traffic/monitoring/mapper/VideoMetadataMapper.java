package com.traffic.monitoring.mapper;

import com.traffic.monitoring.dto.VideoMetaDataDTO;
import com.traffic.monitoring.model.VideoMetaData;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class VideoMetadataMapper {
    
    /**
     * Entity -> DTO
     */
    public VideoMetaDataDTO toDTO(VideoMetaData video) {
        if (video == null) {
            return null;
        }
        
        VideoMetaDataDTO dto = new VideoMetaDataDTO();
        dto.setId(video.getId());
        dto.setVideoId(video.getVideoId());
        dto.setOriginalFilename(video.getOriginalFilename());
        dto.setFilePath(video.getFilePath());
        dto.setProcessedFilePath(video.getProcessedFilePath());
        dto.setDurationSeconds(video.getDurationSeconds());
        dto.setFps(video.getFps());
        dto.setWidth(video.getWidth());
        dto.setHeight(video.getHeight());
        dto.setTotalFrames(video.getTotalFrames());
        dto.setStatus(video.getStatus() != null ? video.getStatus().name() : null);
        dto.setUploadDate(video.getUploadDate());
        dto.setProcessingStart(video.getProcessingStart());
        dto.setProcessingEnd(video.getProcessingEnd());
        
        return dto;
    }
    
    /**
     * DTO -> Entity
     */
    public VideoMetaData toEntity(VideoMetaDataDTO dto) {
        if (dto == null) {
            return null;
        }
        
        VideoMetaData video = new VideoMetaData();
        video.setId(dto.getId());
        video.setVideoId(dto.getVideoId());
        video.setOriginalFilename(dto.getOriginalFilename());
        video.setFilePath(dto.getFilePath());
        video.setProcessedFilePath(dto.getProcessedFilePath());
        video.setDurationSeconds(dto.getDurationSeconds());
        video.setFps(dto.getFps());
        video.setWidth(dto.getWidth());
        video.setHeight(dto.getHeight());
        video.setTotalFrames(dto.getTotalFrames());
        
        if (dto.getStatus() != null) {
            video.setStatus(VideoMetaData.ProcessingStatus.valueOf(dto.getStatus()));
        }
        
        video.setUploadDate(dto.getUploadDate());
        video.setProcessingStart(dto.getProcessingStart());
        video.setProcessingEnd(dto.getProcessingEnd());
        
        return video;
    }
    
  
    public List<VideoMetaDataDTO> toDTOList(List<VideoMetaData> videos) {
        return videos.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }
}