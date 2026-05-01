package com.traffic.monitoring.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VideoMetaDataDTO {
    
    private Long id;
    private String videoId;
    private String originalFilename;
    private String filePath;
    private String processedFilePath;
    private Integer durationSeconds;
    private Double fps;
    private Integer width;
    private Integer height;
    private Integer totalFrames;
    private String status;
    private LocalDateTime uploadDate;
    private LocalDateTime processingStart;
    private LocalDateTime processingEnd;
}