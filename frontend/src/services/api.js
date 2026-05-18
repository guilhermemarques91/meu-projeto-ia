import axios from 'axios';

const api = axios.create({
  baseURL: '/',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// O interceptor de 401 fica no AuthInterceptor (src/components/AuthInterceptor.jsx)
// para ter acesso ao navigate do React Router sem causar reload de página.
api.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)
);

export default api;
