import apiClient from './client';

export const authApi = {
  login: async (email, password) => {
    return apiClient.post('/auth/login', { email, password });
  },

  register: async (userData) => {
    return apiClient.post('/auth/register', userData);
  },

  refreshToken: async (refreshToken) => {
    return apiClient.post('/auth/refresh', { refreshToken });
  },

  getMe: async () => {
    return apiClient.get('/auth/me');
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      // Continue client-side logout even if server endpoint fails
      console.warn('Backend logout notification failed', e);
    }
  },
};

export default authApi;
