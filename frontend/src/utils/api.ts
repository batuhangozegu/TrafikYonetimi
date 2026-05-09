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
  getById: (id: any) => api.get(`/videos/${id}`),
  getByVideoId: (videoId: any) => api.get(`/videos/by-video-id/${videoId}`),
  upload: (formData: any) => {
    // Content-Type'ı elle set etme — axios bunu boundary ile otomatik ayarlar
    return axios.post(`${API_BASE_URL}/videos/upload`, formData);
  },
  delete: (id: any) => api.delete(`/videos/${id}`),
  updateStatus: (videoId: any, status: any) =>
    api.put(`/videos/${videoId}/status?status=${status}`),
  reprocess: (videoId: any) => api.post(`/videos/${videoId}/reprocess`),
  jobStatus: (videoId: any) => api.get(`/videos/${videoId}/job-status`),
};

// Detection API
export const detectionAPI = {
  getAll: () => api.get('/detections'),
  getByVideoId: (videoId: any) => api.get(`/detections/video/${videoId}`),
  searchByPlate: (plate: any) => api.get(`/detections/search?plate=${plate}`),
  getByType: (type: any) => api.get(`/detections/type/${type}`),
  getSpeeders: (limit: any) => api.get(`/detections/speeders?limit=${limit}`),
};

// Analytics API
export const analyticsAPI = {
  getStats: (videoId: any) => api.get(`/analytics/stats/${videoId}`),
};

export default api;