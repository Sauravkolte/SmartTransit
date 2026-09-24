import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import authApi from '../api/authApi';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      setAuth: (authData) => {
        set({
          user: authData.user,
          accessToken: authData.accessToken,
          refreshToken: authData.refreshToken,
          isAuthenticated: true,
          error: null,
        });
      },

      setUser: (user) => set({ user }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.login(email, password);
          const data = res.data; // ApiResponse unwrapped
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return data;
        } catch (err) {
          const errorMessage = err.message || err.response?.data?.message || 'Login failed. Please check your credentials.';
          set({ isLoading: false, error: errorMessage });
          throw new Error(errorMessage);
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.register(userData);
          const data = res.data;
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return data;
        } catch (err) {
          const errorMessage = err.message || err.response?.data?.message || 'Registration failed.';
          set({ isLoading: false, error: errorMessage });
          throw new Error(errorMessage);
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
          localStorage.removeItem('smarttransit-auth');
        }
      },

      initializeAuth: async () => {
        const { accessToken } = get();
        if (!accessToken) return;

        try {
          const res = await authApi.getMe();
          if (res?.data) {
            set({ user: res.data, isAuthenticated: true });
          }
        } catch (e) {
          console.warn('Session verification failed, logging out', e);
          get().logout();
        }
      },

      isAdmin: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some((r) => r === 'ROLE_ADMIN' || r === 'ROLE_SUPER_ADMIN' || r.name === 'ROLE_ADMIN' || r.name === 'ROLE_SUPER_ADMIN');
      },

      isDriver: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some((r) => r === 'ROLE_DRIVER' || r.name === 'ROLE_DRIVER');
      },

      isPassenger: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some((r) => r === 'ROLE_PASSENGER' || r.name === 'ROLE_PASSENGER');
      },
    }),
    {
      name: 'smarttransit-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
