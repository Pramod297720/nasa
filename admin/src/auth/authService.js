import apiService from '@/lib/apiService.js';
import { getCookie, setCookie } from '../utils/cookieUtils';

const authService = {

    register: async (credentials) => {
        try {
            const response = await apiService.post('/auth/register', credentials);
            return response.data
        } catch (error) {
            console.log(error);
            throw error;
        }
    },
    updateMe: async (data) => {
        try {
            const response = await apiService.put('auth/me', data, {
                withCredentials: true
            });
            return response.data;
        } catch (error) {
            throw error;
        }
    },
    login: async (credentials) => {
        try {
            const response = await apiService.post('/auth/admin-login', credentials, {
                withCredentials: true
            });

            const accessToken = response.data.accessToken;
            const refreshToken = response.data.refreshToken;
            setCookie('accessToken', accessToken.token, accessToken.expiresIn, "seconds");
            setCookie('refreshToken', refreshToken.token, refreshToken.expiresIn, "seconds");
            return response.data
        } catch (error) {
            console.log(error);
            throw error;
        }
    }, verifyEmailToken: async (token) => {
        try {
            const response = await apiService.get(`auth/verify-email?token=${token}`);
            return response.data;
        } catch (error) {
            throw error;
        }
    },
    refreshToken: async () => {
        try {
            const response = await apiService.post('auth/refresh-token', {
                refreshToken: getCookie('refreshToken')
            }, {
                withCredentials: true
            })
            const accessToken = response.data.accessToken;
            setCookie('accessToken', accessToken.token, accessToken.expiresIn, "seconds");
            return response.data
        } catch (error) {
            console.log(error);
            throw error;
        }
    }, resendVerificationEmail: async (email) => {
        try {
            const response = await apiService.post('auth/resend-verification-email', { email });
            return response.data;
        } catch (error) {
            throw error;
        }
    },
    fetchMe: async () => {
        try {
            const response = await apiService.get('auth/me', null, {
                withCredentials: true
            });
            console.log("Fetch me response: ", response.data);
            return response.data;
        } catch (error) {
            console.log("Error fetching me: ", error);
            console.error(error);
            throw error;
        }
    }
    , requestPasswordReset: async (email) => {
        try {
            const response = await apiService.post('auth/forgot-password', { email: email })
            return response.data
        } catch (error) {
            console.log(error);
            throw error;
        }
    }
    // , verifyPasswordResetToken: async (resetPasswordToken) => {
    //     try {
    //         const response = await apiService.get(`auth/verify-password-reset-token/${resetPasswordToken}`);
    //         return response.data;
    //     } catch (error) {
    //         console.log(error);
    //         throw error;
    //     }
    // }
    , resetPassword: async (resetPasswordToken, newPassword) => {
        try {
            const response = await apiService.post(`auth/reset-password`, { token: resetPasswordToken, newPassword });
            return response.data;
        } catch (error) {
            console.log(error);
            throw error;
        }
    },
    logout: async () => {
        try {
            const response = await apiService.post('auth/logout', null, {
                withCredentials: true
            });
            return response.data;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }


};
export default authService;