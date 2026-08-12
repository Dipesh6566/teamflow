import axios from 'axios';

// Create an Axios instance configured to talk to our Express backend
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // Crucial for sending the HTTP-only JWT cookie
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to uniformly handle errors globally if needed
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // We can extract the custom error message we sent from the backend
    const customError = error.response?.data?.message || error.message;
    return Promise.reject(new Error(customError));
  }
);

export default api;
