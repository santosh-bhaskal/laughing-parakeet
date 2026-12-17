import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService, pushNotificationService } from '../api/services';
import { setOnUnauthorizedCallback } from '../api/client';

export interface AuthUser {
  id?: number | string;
  name?: string;
  email: string;
  role?: string;
  [key: string]: any;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  signup: (data: { firstName: string; lastName: string; email: string; password: string }) => Promise<void>;
  googleAuth: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();

    // Register callback for 401 unauthorized errors
    setOnUnauthorizedCallback(() => {
      setUser(null);
      setToken(null);
    });
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('@auth_token');
      const storedUser = await AsyncStorage.getItem('@auth_user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        void pushNotificationService.registerCurrentDevice();
      }
    } catch (e) {
      console.warn('Failed to restore auth session from storage', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: { email: string; password: string }) => {
    const res = await authService.login(credentials);
    if (res?.token) {
      setToken(res.token);
      setUser(res.user || { email: credentials.email });
    }
  };

  const signup = async (data: { firstName: string; lastName: string; email: string; password: string }) => {
    await authService.signup(data);
    await login({ email: data.email, password: data.password });
  };

  const googleSignIn = async (idToken: string) => {
    const res = await authService.googleAuth(idToken);
    if (res?.token) {
      setToken(res.token);
      setUser(res.user);
    }
  };

  const googleAuth = async (idToken: string) => {
    const res = await authService.googleAuth(idToken);
    if (res?.token) {
      setToken(res.token);
      setUser(res.user);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (e) {
      console.warn('Error during logout', e);
    } finally {
      setUser(null);
      setToken(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, googleAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
