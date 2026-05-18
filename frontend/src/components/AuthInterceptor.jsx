import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

export default function AuthInterceptor({ children }) {
  const navigate  = useNavigate();
  const location  = useLocation();

  useEffect(() => {
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        const status   = err.response?.status;
        const url      = err.config?.url ?? '';
        const isLogin  = url.includes('/auth/login');
        const onLogin  = location.pathname === '/login';

        // 401 em endpoint protegido (não é a rota de login): desloga e redireciona
        if (status === 401 && !isLogin && !onLogin) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          navigate('/login', { replace: true });
        }

        return Promise.reject(err);
      }
    );

    return () => api.interceptors.response.eject(id);
  }, [navigate, location.pathname]);

  return children;
}
