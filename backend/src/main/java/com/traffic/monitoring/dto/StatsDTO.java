package com.traffic.monitoring.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StatsDTO {
    
    private String videoId;
    private Long totalVehicles;
    private Double averageSpeed;
    private Double maxSpeed;
    private Double minSpeed;
    private Map<String, Long> vehicleTypeDistribution;
    private Map<Integer, Long> laneDistribution;
    private Long platesDetected;
}