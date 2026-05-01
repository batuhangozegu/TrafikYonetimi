package com.traffic.monitoring.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VideoUploadResponse {
    
    private String videoId;
    private String message;
    private String filename;
    private Long fileSize;
}