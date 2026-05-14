// src/services/api.js

import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

// Define the Base URL for your Spring Boot backend
const BASE_URL = 'http://localhost:8080/api'; 

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt_token'); 
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle security failures
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Handle network/connection errors
        if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
            console.error('Backend server is not running or unreachable. Make sure Spring Boot is running on http://localhost:8080');
            // Don't redirect on network errors, let the component handle the error message
        }
        
        // If server returns 401/403, check for token expiration and redirect
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            const token = localStorage.getItem('jwt_token');
            if (token) {
                try {
                    const decoded = jwtDecode(token);
                    if (decoded.exp * 1000 < Date.now()) {
                        localStorage.removeItem('jwt_token');
                        window.location.href = '/login'; 
                    }
                } catch {
                    localStorage.removeItem('jwt_token');
                    window.location.href = '/login';
                }
            }
        }
        return Promise.reject(error);
    }
);

// --- CRUCIAL FIX: Default Export for API Instance ---
export default api;