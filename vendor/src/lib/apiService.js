// import axios from 'axios';
// import authService from '@/auth/authService';
// import { deleteCookie, getCookie } from '@/utils/cookieUtils';

// const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

// const apiService = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

// const refreshAccessToken = async () => {
//     const refreshToken = getCookie('refreshToken');
//     if (!refreshToken) {
//         throw new Error('No refresh token available.');
//     }

//     try {
//         const data = await authService.refreshToken(refreshToken);
//         // authService.refreshToken may set cookies server-side or return tokens in the response.
//         // Prefer an explicit access token returned by the endpoint, otherwise fall back to cookie.
//         if (!data) {
//             throw new Error('Refresh token response invalid.');
//         }
//         const newAccessToken = data?.accessToken || getCookie('accessToken');
//         if (!newAccessToken) {
//             throw new Error('Refresh failed: no access token returned.');
//         }
//         return newAccessToken;
//     } catch (err) {
//         console.error('Error refreshing access token:', err);
//         // Rethrow the original error so caller can inspect error.response and error code
//         throw err;
//     }
// };

// apiService.interceptors.request.use(
//     (config) => {
//         const token = getCookie('accessToken');
//         console.log('Request Interceptor - Access Token:', token);
//         if (token && !config._retry) {
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         config.headers['X-Portal'] = import.meta.env.VITE_PORTAL || 'VENDOR_PORTAL';
//         return config;
//     },
//     (error) => Promise.reject(error)
// );

// apiService.interceptors.response.use(
//     (response) => response,
//     async (error) => {
//         const originalRequest = error.config;
//         console.log("error:", error);
//         const errorCode = error?.response?.data?.error?.code;
//         console.log("errorCode:", errorCode);
//         // If server indicates the response token is invalid, stop and reject immediately
//         if (errorCode === "INVALID_RESPONSE_TOKEN") {
//             console.error("Invalid response token. Stopping request.");
//             return Promise.reject(error);
//         }

//         // Determine whether we should attempt a refresh: explicit code or 401 status
//         const shouldAttemptRefresh =
//             errorCode === "INVALID_ACCESS_TOKEN" || error?.response?.status === 401;

//         if (shouldAttemptRefresh && !originalRequest._retry) {
//             originalRequest._retry = true;

//             const hasRefreshToken = !!getCookie('refreshToken');
//             if (!hasRefreshToken) {
//                 console.warn('No refresh token available. Clearing tokens and rejecting.');
//                 // Ensure both tokens are removed to log user out client-side
//                 deleteCookie('accessToken');
//                 deleteCookie('refreshToken');
//                 return Promise.reject(error);
//             }

//             try {
//                 const newAccessToken = await refreshAccessToken();
//                 // Ensure headers exist
//                 originalRequest.headers = originalRequest.headers || {};
//                 originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
//                 return apiService(originalRequest);
//             } catch (refreshError) {
//                 console.error('Token refresh failed:', refreshError);
//                 // If refresh failed because the refresh token is invalid, remove refresh token immediately
//                 const refreshErrorCode = refreshError?.response?.data?.error?.code;
//                 if (refreshErrorCode === 'INVALID_REFRESH_TOKEN') {
//                     console.warn('Refresh token invalid. Clearing refresh token and access token.');
//                     deleteCookie('refreshToken');
//                     deleteCookie('accessToken');
//                 }
//                 return Promise.reject(refreshError);
//             }
//         }

//         return Promise.reject(error);
//     }
// );

// export default apiService;
import axios from 'axios';
import authService from '@/auth/authService';
import { deleteCookie, getCookie } from '@/utils/cookieUtils';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const apiService = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

// Track if we're already refreshing to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
// Queue for requests waiting for token refresh
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach(prom => {
        if (token) {
            prom.resolve(token);
        } else {
            prom.reject(error);
        }
    });
    failedQueue = [];
};

const refreshAccessToken = async () => {
    const refreshToken = getCookie('refreshToken');
    if (!refreshToken) {
        throw new Error('No refresh token available.');
    }

    try {
        const data = await authService.refreshToken(refreshToken);
        if (!data) {
            throw new Error('Refresh token response invalid.');
        }
        const newAccessToken = data?.accessToken || getCookie('accessToken');
        if (!newAccessToken) {
            throw new Error('Refresh failed: no access token returned.');
        }
        return newAccessToken;
    } catch (err) {
        console.error('Error refreshing access token:', err);
        throw err;
    }
};

apiService.interceptors.request.use(
    (config) => {
        const token = getCookie('accessToken');
        console.log('Request Interceptor - Access Token:', token);
        if (token && !config._retry) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.headers['X-Portal'] = import.meta.env.VITE_PORTAL || 'VENDOR_PORTAL';
        return config;
    },
    (error) => Promise.reject(error)
);

apiService.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If this request has already been retried, reject immediately to prevent loops
        if (originalRequest._retry) {
            return Promise.reject(error);
        }

        const errorCode = error?.response?.data?.error?.code;

        // If server indicates the response token is invalid, stop and reject immediately
        if (errorCode === "INVALID_RESPONSE_TOKEN") {
            console.error("Invalid response token. Stopping request.");
            return Promise.reject(error);
        }

        // Determine whether we should attempt a refresh
        const shouldAttemptRefresh =
            errorCode === "INVALID_ACCESS_TOKEN" || error?.response?.status === 401;

        if (shouldAttemptRefresh) {
            // If we're already refreshing, add this request to the queue
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then(token => {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return apiService(originalRequest);
                }).catch(err => {
                    return Promise.reject(err);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            const hasRefreshToken = !!getCookie('refreshToken');
            if (!hasRefreshToken) {
                console.warn('No refresh token available. Clearing tokens and rejecting.');
                deleteCookie('accessToken');
                deleteCookie('refreshToken');
                isRefreshing = false;
                return Promise.reject(error);
            }

            try {
                const newAccessToken = await refreshAccessToken();
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

                // Process all queued requests with the new token
                processQueue(null, newAccessToken);
                isRefreshing = false;

                return apiService(originalRequest);
            } catch (refreshError) {
                console.error('Token refresh failed:', refreshError);

                const refreshErrorCode = refreshError?.response?.data?.error?.code;
                if (refreshErrorCode === 'INVALID_REFRESH_TOKEN') {
                    console.warn('Refresh token invalid. Clearing tokens and redirecting to login.');
                    deleteCookie('refreshToken');
                    deleteCookie('accessToken');

                    // Process all queued requests with the error
                    processQueue(refreshError, null);
                    isRefreshing = false;

                    // Optional: Redirect to login page
                    if (typeof window !== 'undefined') {
                        window.location.href = '/login';
                    }
                }

                isRefreshing = false;
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default apiService;