import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api')
});

// Interceptor to inject bearer token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Auth API Methods
export const registerUser = (userData) => API.post('/auth/register', userData);
export const verifyOTP = (otpData) => API.post('/auth/verify-otp', otpData);
export const resendOTP = (email) => API.post('/auth/resend-otp', { email });
export const loginUser = (loginData) => API.post('/auth/login', loginData);

// Issues API Methods
export const getAllIssues = (params = {}) => API.get('/issues', { params });
export const getMyIssues = () => API.get('/issues/my-issues');
export const getIssue = (id) => API.get(`/issues/${id}`);
export const createIssue = (issueData) => API.post('/issues', issueData); // accepts FormData for photo uploads
export const updateIssueStatus = (id, status) => API.put(`/issues/${id}/status`, { status });
export const updateIssueDepartment = (id, department) => API.put(`/issues/${id}/department`, { department });
export const toggleSupport = (id) => API.put(`/issues/${id}/support`);
export const deleteIssue = (id) => API.delete(`/issues/${id}`);
export const getStats = () => API.get('/issues/stats');
export const getPublicStats = () => API.get('/issues/public-stats');
export const getNearbyIssues = (params) => API.get('/issues/nearby', { params });

export default API;
