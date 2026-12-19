import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('tokenx_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('tokenx_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getMe()
      .then(({ data }) => {
        setUser(data.data);
        localStorage.setItem('tokenx_user', JSON.stringify(data.data));
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = ({ user, accessToken, refreshToken }) => {
    localStorage.setItem('tokenx_access_token', accessToken);
    localStorage.setItem('tokenx_refresh_token', refreshToken);
    localStorage.setItem('tokenx_user', JSON.stringify(user));
    setUser(user);
  };

  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    persistSession(data.data);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    persistSession(data.data);
    return data.data.user;
  };

  const logout = () => {
    localStorage.removeItem('tokenx_access_token');
    localStorage.removeItem('tokenx_refresh_token');
    localStorage.removeItem('tokenx_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
