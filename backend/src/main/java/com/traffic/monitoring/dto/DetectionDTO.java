package com.traffic.monitoring.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DetectionDTO {
    
    private Long id;
    private String videoId;
    private Integer frameNumber;
    private Double timestamp;
    private String vehicleType;
    private Double confidence;
    private BoundingBox bbox;
    private Double speedKmh;
    private Integer laneNumber;
    private String plateNumber;
    private Double plateConfidence;
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BoundingBox {
        private Integer x1;
        private Integer y1;
        private Integer x2;
        private Integer y2;
    }
}