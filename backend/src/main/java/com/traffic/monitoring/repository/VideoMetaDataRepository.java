package com.traffic.monitoring.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.traffic.monitoring.model.VideoMetaData;
import java.util.List;


@Repository
public interface VideoMetaDataRepository extends JpaRepository<VideoMetaData, Long> {

	Optional<VideoMetaData> findByVideoId(String videoId);
	
	List<VideoMetaData> findByStatus(VideoMetaData.ProcessingStatus status);
	
	List<VideoMetaData> findAllByOrderByUploadDateDesc();
}
