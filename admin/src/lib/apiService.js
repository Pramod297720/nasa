import axios from 'axios';
import authService from '@/auth/authService';
import { deleteCookie, getCookie } from '@/utils/cookieUtils';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

const apiService = axios.create({ baseURL: API_BASE_URL });

const refreshAccessToken = async () => {
    const refreshToken = getCookie('refreshToken');
    if (!refreshToken) {
        throw new Error('No refresh token available.');
    }

    try {
        const data = await authService.refreshToken();
        if (!data?.user) {
            throw new Error('Refresh token is invalid or expired.');
        }
        return getCookie('accessToken');
    } catch (err) {
        console.error('Error refreshing access token:', err);
        throw new Error('Failed to refresh access token.');
    }
};

apiService.interceptors.request.use(
    (config) => {
        const token = getCookie('accessToken');
        if (token && !config._retry) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.headers['X-Portal'] = import.meta.env.VITE_PORTAL || 'ADMIN_PORTAL';
        return config;
    },
    (error) => Promise.reject(error)
);

apiService.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const errorCode = error?.response?.data?.error?.code;

        if (errorCode === "INVALID_RESPONSE_TOKEN") {
            console.error("Invalid response token. Stopping request.");
            return Promise.reject(error);
        }
        if (errorCode === "INVALID_ACCESS_TOKEN") {
            console.log("Invalid access token. Stopping request.");
            deleteCookie('accessToken');
        }

        if (error?.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            const hasRefreshToken = !!getCookie('refreshToken');
            if (!hasRefreshToken) {
                console.warn('No refresh token available. Skipping retry.');
                return Promise.reject(error);
            }

            try {
                const newAccessToken = await refreshAccessToken();
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                return apiService(originalRequest);
            } catch (refreshError) {
                console.error('Token refresh failed:', refreshError);
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default apiService;
