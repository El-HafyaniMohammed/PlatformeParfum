import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').trim().replace(/\/+$/, '');
const apiBaseUrl = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallbackMessage = 'Impossible de traiter la demande.') {
  const data = error?.response?.data;
  if (!data) {
    return error?.message === 'Network Error'
      ? 'Le serveur backend ne répond pas. Vérifiez qu’il est démarré.'
      : fallbackMessage;
  }

  if (data.errors && typeof data.errors === 'object') {
    const messages = Object.values(data.errors).filter(Boolean);
    if (messages.length > 0) {
      return messages.join(' — ');
    }
  }

  return data.message || fallbackMessage;
}

export default api;
