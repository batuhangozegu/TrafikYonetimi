package com.traffic.monitoring.mapper;

import com.traffic.monitoring.dto.DetectionDTO;
import com.traffic.monitoring.model.Detection;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class DetectionMapper {
    

    public DetectionDTO toDTO(Detection detection) {
        if (detection == null) {
            return null;
        }
        
        DetectionDTO dto = new DetectionDTO();
        dto.setId(detection.getId());
        dto.setVideoId(detection.getVideoId());
        dto.setFrameNumber(detection.getFrameNumber());
        dto.setTimestamp(detection.getTimestamp());
        dto.setVehicleType(detection.getVehicleType());
        dto.setConfidence(detection.getConfidence());
        

        DetectionDTO.BoundingBox bbox = new DetectionDTO.BoundingBox(
            detection.getBboxX1(),
            detection.getBboxY1(),
            detection.getBboxX2(),
            detection.getBboxY2()
        );
        dto.setBbox(bbox);
        
        dto.setSpeedKmh(detection.getSpeedKmh());
        dto.setLaneNumber(detection.getLaneNumber());
        dto.setPlateNumber(detection.getPlateNumber());
        dto.setPlateConfidence(detection.getPlateConfidence());
        
        return dto;
    }

    public Detection toEntity(DetectionDTO dto) {
        if (dto == null) {
            return null;
        }
        
        Detection detection = new Detection();
        detection.setId(dto.getId());
        detection.setVideoId(dto.getVideoId());
        detection.setFrameNumber(dto.getFrameNumber());
        detection.setTimestamp(dto.getTimestamp());
        detection.setVehicleType(dto.getVehicleType());
        detection.setConfidence(dto.getConfidence());

        if (dto.getBbox() != null) {
            detection.setBboxX1(dto.getBbox().getX1());
            detection.setBboxY1(dto.getBbox().getY1());
            detection.setBboxX2(dto.getBbox().getX2());
            detection.setBboxY2(dto.getBbox().getY2());
        }
        
        detection.setSpeedKmh(dto.getSpeedKmh());
        detection.setLaneNumber(dto.getLaneNumber());
        detection.setPlateNumber(dto.getPlateNumber());
        detection.setPlateConfidence(dto.getPlateConfidence());
        
        return detection;
    }
    

    public List<DetectionDTO> toDTOList(List<Detection> detections) {
        return detections.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }
    

    public List<Detection> toEntityList(List<DetectionDTO> dtos) {
        return dtos.stream()
                .map(this::toEntity)
                .collect(Collectors.toList());
    }
}