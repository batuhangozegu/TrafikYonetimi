package com.traffic.monitoring.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "video_metadata")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VideoMetaData {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "video_id", unique = true)
    private String videoId;
    
    @Column(name = "original_filename")
    private String originalFilename;
    
    @Column(name = "file_path")
    private String filePath;
    
    @Column(name = "processed_file_path")
    private String processedFilePath;
    
    @Column(name = "duration_seconds")
    private Integer durationSeconds;
    
    @Column(name = "fps")
    private Double fps;
    
    @Column(name = "width")
    private Integer width;
    
    @Column(name = "height")
    private Integer height;
    
    @Column(name = "total_frames")
    private Integer totalFrames;
    
    @Column(name = "status")
    @Enumerated(EnumType.STRING)
    private ProcessingStatus status;
    
    @Column(name = "upload_date")
    private LocalDateTime uploadDate;
    
    @Column(name = "processing_start")
    private LocalDateTime processingStart;
    
    @Column(name = "processing_end")
    private LocalDateTime processingEnd;
    
    @PrePersist
    protected void onCreate() {
        uploadDate = LocalDateTime.now();
        status = ProcessingStatus.UPLOADED;
    }

    private String jobId;
    private Integer totalVehicles;
    private Integer totalPlates;
    
    public enum ProcessingStatus {
        UPLOADED,
        PROCESSING,
        COMPLETED,
        FAILED
    }
}