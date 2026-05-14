// src/hooks/useAuth.js
import { useState } from 'react';
import api from '../services/api';
import { jwtDecode } from 'jwt-decode';

// Function to read and decode the token for initial state setup
const getInitialAuthState = () => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
        try {
            const decoded = jwtDecode(token);
            if (decoded.exp * 1000 > Date.now()) {
                const role = Array.isArray(decoded.roles) ? decoded.roles[0] : decoded.roles;
                const user = { 
                    id: decoded.id, 
                    email: decoded.sub, 
                    role: role 
                };
                return { 
                    user: user, 
                    isAuthenticated: true 
                };
            }
        } catch { 
            // Token is corrupted, ignore
        }
    }
    return { 
        user: null, 
        isAuthenticated: false 
    };
};

const useAuth = () => {
  // Use the initializer function to set the initial state.
  const [{ user, isAuthenticated }, setAuthState] = useState(getInitialAuthState);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const token = response.data.token;

      localStorage.setItem('jwt_token', token);
      const decoded = jwtDecode(token);

      const role = decoded.roles[0];
      const userData = { id: decoded.id, email: decoded.sub, role: role };
      
      setAuthState({ user: userData, isAuthenticated: true });
      
      return role;

    } catch (error) {
      console.error('Login failed:', error.response ? error.response.data : error.message);
      throw error;
    }
  };

  const loginWithToken = (token) => {
    try {
      localStorage.setItem('jwt_token', token);
      const decoded = jwtDecode(token);
      const role = decoded.roles?.[0] || decoded.roles;
      const userData = { 
        id: decoded.id, 
        email: decoded.sub, 
        role: role 
      };
      setAuthState({ user: userData, isAuthenticated: true });
      return role;
    } catch (error) {
      console.error('Token login failed:', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('jwt_token');
    setAuthState({ user: null, isAuthenticated: false });
  };

  return { isAuthenticated, user, login, loginWithToken, logout };
};

export default useAuth;