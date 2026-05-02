package com.traffic.monitoring.controller;

import com.traffic.monitoring.dto.DetectionDTO;
import com.traffic.monitoring.mapper.DetectionMapper;
import com.traffic.monitoring.model.Detection;
import com.traffic.monitoring.service.DetectionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/detections")
@RequiredArgsConstructor
public class DetectionController {
    
    private final DetectionService detectionService;
    private final DetectionMapper detectionMapper;
 
    @GetMapping
    public ResponseEntity<List<DetectionDTO>> getAllDetections() {
        List<Detection> detections = detectionService.getAllDetections();
        List<DetectionDTO> dtos = detectionMapper.toDTOList(detections);
        return ResponseEntity.ok(dtos);
    }
    
   
    @GetMapping("/{id}")
    public ResponseEntity<DetectionDTO> getDetectionById(@PathVariable Long id) {
        Detection detection = detectionService.getDetectionById(id);
        DetectionDTO dto = detectionMapper.toDTO(detection);
        return ResponseEntity.ok(dto);
    }
    
   
    @GetMapping("/video/{videoId}")
    public ResponseEntity<List<DetectionDTO>> getDetectionsByVideoId(@PathVariable String videoId) {
        List<Detection> detections = detectionService.getDetectionsByVideoId(videoId);
        List<DetectionDTO> dtos = detectionMapper.toDTOList(detections);
        return ResponseEntity.ok(dtos);
    }
    
 
    @GetMapping("/search")
    public ResponseEntity<List<DetectionDTO>> searchByPlate(@RequestParam String plate) {
        List<Detection> detections = detectionService.searchByPlateNumber(plate);
        List<DetectionDTO> dtos = detectionMapper.toDTOList(detections);
        return ResponseEntity.ok(dtos);
    }
    
 
    @GetMapping("/type/{vehicleType}")
    public ResponseEntity<List<DetectionDTO>> getByVehicleType(@PathVariable String vehicleType) {
        List<Detection> detections = detectionService.getDetectionsByVehicleType(vehicleType);
        List<DetectionDTO> dtos = detectionMapper.toDTOList(detections);
        return ResponseEntity.ok(dtos);
    }
    
  
    @GetMapping("/speeders")
    public ResponseEntity<List<DetectionDTO>> getSpeeders(@RequestParam Double limit) {
        List<Detection> detections = detectionService.getSpeeders(limit);
        List<DetectionDTO> dtos = detectionMapper.toDTOList(detections);
        return ResponseEntity.ok(dtos);
    }
    
   
    @PostMapping
    public ResponseEntity<DetectionDTO> createDetection(@RequestBody DetectionDTO detectionDTO) {
        Detection detection = detectionMapper.toEntity(detectionDTO);
        Detection saved = detectionService.saveDetection(detection);
        DetectionDTO dto = detectionMapper.toDTO(saved);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }
    
  
    @PostMapping("/batch")
    public ResponseEntity<String> createDetectionsBatch(@RequestBody List<DetectionDTO> detectionDTOs) {
        List<Detection> detections = detectionMapper.toEntityList(detectionDTOs);
        detectionService.saveDetections(detections);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body("Successfully saved " + detections.size() + " detections");
    }
    
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDetection(@PathVariable Long id) {
        detectionService.deleteDetection(id);
        return ResponseEntity.noContent().build();
    }
}