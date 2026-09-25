import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import authApi from '../api/authApi';

const extractUserFromAuthPayload = (data) => {
  if (!data) return null;
  if (data.user && (data.user.email || data.user.roles)) {
    return data.user;
  }
  return {
    id: data.userId || data.id,
    email: data.email,
    name: data.name || data.email?.split('@')[0] || 'User',
    roles: data.roles || [],
  };
};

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
        const userObj = extractUserFromAuthPayload(authData);
        set({
          user: userObj,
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
          // Clear any expired token before logging in
          localStorage.removeItem('smarttransit-auth');
          const res = await authApi.login(email, password);
          const data = res?.data || res;
          const userObj = extractUserFromAuthPayload(data);

          set({
            user: userObj,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return { ...data, user: userObj, roles: userObj.roles };
        } catch (err) {
          const errorMessage =
            err?.message ||
            err?.response?.data?.message ||
            'Login failed. Please check your email and password.';
          set({ isLoading: false, error: errorMessage });
          throw new Error(errorMessage);
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          localStorage.removeItem('smarttransit-auth');
          const res = await authApi.register(userData);
          const data = res?.data || res;
          const userObj = extractUserFromAuthPayload(data);

          set({
            user: userObj,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return { ...data, user: userObj, roles: userObj.roles };
        } catch (err) {
          const errorMessage =
            err?.message ||
            err?.response?.data?.message ||
            'Registration failed.';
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
          const meData = res?.data || res;
          if (meData && (meData.email || meData.id || meData.userId)) {
            set({
              user: extractUserFromAuthPayload(meData),
              isAuthenticated: true,
            });
          }
        } catch (e) {
          console.warn('Session verification failed, clearing expired session');
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
          localStorage.removeItem('smarttransit-auth');
        }
      },

      isAdmin: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some(
          (r) =>
            r === 'ROLE_ADMIN' ||
            r === 'ROLE_SUPER_ADMIN' ||
            r?.name === 'ROLE_ADMIN' ||
            r?.name === 'ROLE_SUPER_ADMIN'
        );
      },

      isDriver: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some((r) => r === 'ROLE_DRIVER' || r?.name === 'ROLE_DRIVER');
      },

      isPassenger: () => {
        const { user } = get();
        if (!user || !user.roles) return false;
        return user.roles.some((r) => r === 'ROLE_PASSENGER' || r?.name === 'ROLE_PASSENGER');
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
