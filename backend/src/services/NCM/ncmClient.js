import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const baseURL = String(process.env.NCM_BASE_URL || "").trim();
const token = String(process.env.NCM_TOKEN || "").trim();
const authScheme = String(process.env.NCM_AUTH_SCHEME || "Bearer").trim();

if (!baseURL) throw new Error("Missing NCM_BASE_URL in .env");
if (!token) throw new Error("Missing NCM_TOKEN in .env");

export const ncmApi = axios.create({
  baseURL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    Authorization: `${authScheme} ${token}`,
  },
});

ncmApi.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("NCM API request failed:", {
      method: error.config?.method?.toUpperCase(),
      path: error.config?.url,
      status: error.response?.status,
      code: error.code,
      message:
        error.response?.data?.message ||
        error.response?.data?.detail ||
        error.message,
    });
    return Promise.reject(error);
  },
);
