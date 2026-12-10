import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('trustcart_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage = error?.response?.data?.error?.message;
    const message = serverMessage || error.message || 'Request failed';
    if (error?.response?.status === 401) {
      const url = error?.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('trustcart_token');
      }
    }
    const wrapped = new Error(message);
    wrapped.status = error?.response?.status;
    wrapped.code = error?.response?.data?.error?.code;
    return Promise.reject(wrapped);
  }
);

export function getErrorMessage(err) {
  return err?.message || 'Something went wrong';
}
