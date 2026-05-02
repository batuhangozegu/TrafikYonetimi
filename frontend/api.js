import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Video API
export const videoAPI = {
  getAll: () => api.get('/videos'),
  getById: (id) => api.get(`/videos/${id}`),
  getByVideoId: (videoId) => api.get(`/videos/by-video-id/${videoId}`),
  upload: (formData) => {
    return axios.post(`${API_BASE_URL}/videos/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  delete: (id) => api.delete(`/videos/${id}`),
  updateStatus: (videoId, status) => 
    api.put(`/videos/${videoId}/status?status=${status}`),
};

// Detection API
export const detectionAPI = {
  getAll: () => api.get('/detections'),
  getByVideoId: (videoId) => api.get(`/detections/video/${videoId}`),
  searchByPlate: (plate) => api.get(`/detections/search?plate=${plate}`),
  getByType: (type) => api.get(`/detections/type/${type}`),
  getSpeeders: (limit) => api.get(`/detections/speeders?limit=${limit}`),
};

// Analytics API
export const analyticsAPI = {
  getStats: (videoId) => api.get(`/analytics/stats/${videoId}`),
};

export default api;