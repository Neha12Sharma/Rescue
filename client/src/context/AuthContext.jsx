import React, { createContext, useState } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

function readStoredAuth() {
  try {
    const raw = localStorage.getItem('resq_auth');
    if (!raw) return { user: null, token: null };
    return JSON.parse(raw);
  } catch {
    return { user: null, token: null };
  }
}

export const AuthProvider = ({ children }) => {
  const initial = readStoredAuth();
  const [user, setUser] = useState(initial.user || null);
  const [token, setToken] = useState(initial.token || null);

  const saveAuth = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextUser && nextToken) {
      localStorage.setItem('resq_auth', JSON.stringify({ user: nextUser, token: nextToken }));
    } else {
      localStorage.removeItem('resq_auth');
    }
  };

  const login = async (email, password) => {
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      saveAuth(res.data.user, res.data.token);
      return { success: true, user: res.data.user };
    } catch (err) {
      console.error(err);
      return { success: false, message: err.response?.data?.message || 'Login failed' };
    }
  };

  const register = async (name, email, password, role = 'CITIZEN') => {
    try {
      const res = await axios.post('/api/auth/register', { name, email, password, role });
      saveAuth(res.data.user, res.data.token);
      return { success: true, user: res.data.user };
    } catch (err) {
      console.error(err);
      return { success: false, message: err.response?.data?.message || 'Registration failed' };
    }
  };

  const logout = () => {
    saveAuth(null, null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
