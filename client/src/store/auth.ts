import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthState } from '../types';
import { api } from '../services/api';

interface AuthStore extends AuthState {
  // Actions
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      // Actions
      login: async (email: string, password: string, rememberMe: boolean = true) => {
        set({ isLoading: true });
        try {
          const response = await api.auth.login({ email, password });
          console.log('Login response:', response.data);
          const { user, accessToken } = response.data.data;
          
          console.log('Login - accessToken received:', accessToken ? 'Present' : 'Missing');
          console.log('Login - accessToken value:', accessToken);
          
          // Store token based on rememberMe
          if (rememberMe) {
            localStorage.setItem('auth_token', accessToken);
          } else {
            sessionStorage.setItem('auth_token', accessToken);
          }
          console.log('Login - Token stored in', rememberMe ? 'localStorage' : 'sessionStorage');
          
          set({
            user,
            token: accessToken,
            isAuthenticated: true,
            isLoading: false,
            rememberMe,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        try {
          await api.auth.logout();
        } catch (error) {
          // Continue with logout even if API call fails
          console.error('Logout API call failed:', error);
        } finally {
          // Clear local storage and state
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user');
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },

      setUser: (user: User) => {
        set({ user });
      },

      setToken: (token: string) => {
        const currentRemember = get().rememberMe !== false; // default true
        if (currentRemember) {
          localStorage.setItem('auth_token', token);
        } else {
          sessionStorage.setItem('auth_token', token);
        }
        set({ token, isAuthenticated: true });
      },

      clearAuth: () => {
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          rememberMe: true,
        });
      },

      checkAuth: async () => {
        const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
        console.log('checkAuth - Token from localStorage:', token ? 'Present' : 'Missing');
        console.log('checkAuth - Token value:', token);
        if (!token) {
          set({ isAuthenticated: false });
          return;
        }

        set({ isLoading: true });
        try {
          const response = await api.auth.getProfile();
          const user = response.data.data;
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          // Token is invalid, clear auth
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user');
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
