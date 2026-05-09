package com.traffic.monitoring.service;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class PythonService {

    private final String PYTHON_API = "http://localhost:5000/api";
    private final RestTemplate restTemplate = new RestTemplate();

    public String sendVideoToPython(byte[] fileBytes, String filename) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("video", new ByteArrayResource(fileBytes) {
                @Override
                public String getFilename() {
                    return filename;
                }
            });

            HttpEntity<MultiValueMap<String, Object>> request =
                    new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    PYTHON_API + "/process",
                    request,
                    Map.class
            );

            return (String) response.getBody().get("job_id");

        } catch (Exception e) {
            throw new RuntimeException("Python API hatası: " + e.getMessage());
        }
    }

    public Map getJobStatus(String jobId) {
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(
                    PYTHON_API + "/status/" + jobId,
                    Map.class
            );
            return response.getBody();
        } catch (Exception e) {
            throw new RuntimeException("Status sorgulanamadı: " + e.getMessage());
        }
    }
}