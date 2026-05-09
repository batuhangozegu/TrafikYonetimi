package com.traffic.monitoring.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.traffic.monitoring.model.Detection;

@Repository
public interface DetectionRepository extends JpaRepository<Detection, Long> {
	
	List<Detection> findByVideoId(String videoId);
	
	@org.springframework.transaction.annotation.Transactional
	void deleteByVideoId(String videoId);
	
	List<Detection>findByPlateNumberContaining(String plateNumber);
	
	List<Detection> findByVehicleType(String vehicleType);
 
    List<Detection> findBySpeedKmhGreaterThan(Double speedLimit);
    
    @Query("SELECT COUNT(d) FROM Detection d WHERE d.videoId = :videoID")
    Long countByVideoId(@Param("videoId") String videoId);
    
    @Query("SELECT AVG(d.speedKmh) FROM Detection d WHERE d.videoId = :videoId AND d.speedKmh IS NOT NULL")
    Double averageSpeedByVideoId(@Param("videoId") String videoId);
    
    @Query("SELECT d.vehicleType, COUNT(d) FROM Detection d WHERE d.videoId = :videoId GROUP BY d.vehicleType")
    List<Object[]> countByVehicleTypeGrouped(@Param("videoId") String videoId);
    
    @Query("SELECT d.laneNumber, COUNT(d) FROM Detection d WHERE d.videoId = :videoId GROUP BY d.laneNumber")
    List<Object[]> countByLaneGrouped(@Param("videoId") String videoId);
    
}
