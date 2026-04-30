package com.traffic.monitoring.service;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

import org.springframework.stereotype.Service;

import com.traffic.monitoring.model.Detection;
import com.traffic.monitoring.repository.DetectionRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class DetectionService {

	private final DetectionRepository detectionRepository;
	
	public List<Detection> getAllDetections(){
		return detectionRepository.findAll();
	}
	
	public Detection getDetectionById(Long id) {
		return detectionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Bulunamadı"));
	}
	
	public List<Detection> getDetectionsByVideoId(String videoId) {
		return detectionRepository.findByVideoId(videoId);
	}
	
	public List<Detection> searchByPlateNumber(String plateNumber){
		return detectionRepository.findByPlateNumberContaining(plateNumber);
	}
	
	public List<Detection> getDetectionsByVehicleType(String vehichleType) {
		return detectionRepository.findByVehicleType(vehichleType);
	}
	
	public List<Detection> getSpeeders(Double speedLimit) {
		return detectionRepository.findBySpeedKmhGreaterThan(speedLimit);
	}
	
	@Transactional
	public Detection saveDetection(Detection detection) {
		return detectionRepository.save(detection);
	}
	
	@Transactional
	public void saveDetections(List<Detection> detections) {
		detectionRepository.saveAll(detections);
	}
	
	@Transactional
	public void deleteDetection(Long id) {
		detectionRepository.deleteById(id);
	}
	
	public Map<String, Object> getVideoStatistics(String videoId) {
        Map<String, Object> stats = new HashMap<>();
        
  
        Long totalVehicles = detectionRepository.countByVideoId(videoId);
        stats.put("totalVehicles", totalVehicles);
        

        Double avgSpeed = detectionRepository.averageSpeedByVideoId(videoId);
        stats.put("averageSpeed", avgSpeed != null ? avgSpeed : 0.0);
        

        Map<String, Long> vehicleTypeDistribution = new HashMap<>();
        List<Object[]> typeGroups = detectionRepository.countByVehicleTypeGrouped(videoId);
        for (Object[] row : typeGroups) {
            vehicleTypeDistribution.put((String) row[0], (Long) row[1]);
        }
        stats.put("vehicleTypeDistribution", vehicleTypeDistribution);
        

        Map<Integer, Long> laneDistribution = new HashMap<>();
        List<Object[]> laneGroups = detectionRepository.countByLaneGrouped(videoId);
        for (Object[] row : laneGroups) {
            laneDistribution.put((Integer) row[0], (Long) row[1]);
        }
        stats.put("laneDistribution", laneDistribution);

        List<Detection> detections = detectionRepository.findByVideoId(videoId);
        Double maxSpeed = detections.stream()
                .map(Detection::getSpeedKmh)
                .filter(s -> s != null)
                .max(Double::compare)
                .orElse(0.0);
        
        Double minSpeed = detections.stream()
                .map(Detection::getSpeedKmh)
                .filter(s -> s != null)
                .min(Double::compare)
                .orElse(0.0);
        
        stats.put("maxSpeed", maxSpeed);
        stats.put("minSpeed", minSpeed);
        
        Long platesDetected = detections.stream()
                .filter(d -> d.getPlateNumber() != null)
                .count();
        stats.put("platesDetected", platesDetected);
        
        return stats;
    }
}
