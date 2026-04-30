package com.traffic.monitoring.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "detections")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Detection {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "video_id")
    private String videoId;
    
    @Column(name = "frame_number")
    private Integer frameNumber;
    
    @Column(name = "timestamp")
    private Double timestamp;
    
    @Column(name = "vehicle_type")
    private String vehicleType;
    
    @Column(name = "confidence")
    private Double confidence;
    
    @Column(name = "bbox_x1")
    private Integer bboxX1;
    
    @Column(name = "bbox_y1")
    private Integer bboxY1;
    
    @Column(name = "bbox_x2")
    private Integer bboxX2;
    
    @Column(name = "bbox_y2")
    private Integer bboxY2;
    
    @Column(name = "speed_kmh")
    private Double speedKmh;
    
    @Column(name = "lane_number")
    private Integer laneNumber;
    
    @Column(name = "plate_number", length = 20)
    private String plateNumber;
    
    @Column(name = "plate_confidence")
    private Double plateConfidence;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}