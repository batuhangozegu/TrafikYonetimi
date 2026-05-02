package com.traffic.monitoring.controller;

import com.traffic.monitoring.service.DetectionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {
    
    private final DetectionService detectionService;
    
 
    @GetMapping("/stats/{videoId}")
    public ResponseEntity<Map<String, Object>> getVideoStatistics(@PathVariable String videoId) {
        Map<String, Object> stats = detectionService.getVideoStatistics(videoId);
        return ResponseEntity.ok(stats);
    }
}