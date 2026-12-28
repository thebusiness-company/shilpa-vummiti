import axios from "axios";
import { jwtDecode } from "jwt-decode";

const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
const normalizedApiUrl = rawApiUrl.endsWith("/api")
  ? rawApiUrl.slice(0, -4)
  : rawApiUrl;

export const API_URL =
  normalizedApiUrl || (import.meta.env.DEV ? "http://localhost:8000" : "");

export const isValidToken = (token) => {
  if (!token || typeof token !== "string") return false;
  try {
    const decoded = jwtDecode(token);
    if (!decoded || typeof decoded.exp !== "number") return false;
    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp > currentTime;
  } catch {
    return false;
  }
};

export const API = axios.create({
  baseURL: API_URL ? `${API_URL}/api/` : "/api/",
  headers: {
    Accept: "application/json",
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access");
    if (token) {
      if (isValidToken(token)) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        // Clear expired/corrupted access token to avoid sending invalid headers.
        localStorage.removeItem("access");
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => {
    const contentType = String(response?.headers?.["content-type"] || "").toLowerCase();
    const isHtmlContentType = contentType.includes("text/html");
    const isHtmlBody =
      typeof response?.data === "string" &&
      /^\s*<!doctype\s+html/i.test(response.data);

    if (isHtmlContentType || isHtmlBody) {
      const err = new Error(
        "Received HTML instead of JSON from the API. Verify VITE_API_URL and backend routing."
      );
      err.response = response;
      err.code = "INVALID_CONTENT_TYPE";
      return Promise.reject(err);
    }

    return response;
  },
  (error) => Promise.reject(error)
);

export default API;
