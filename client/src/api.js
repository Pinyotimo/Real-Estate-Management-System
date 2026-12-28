import axios from "axios";

/**
 * Turns VITE_API_URL into the API base, forgiving common paste mistakes:
 * a Markdown link "[https://x](https://x)", a missing slash "https:/x",
 * quotes, spaces, a trailing slash or a trailing /api.
 */
export const normaliseApiUrl = (raw) => {
  if (!raw) return "";
  let v = String(raw).trim().replace(/^['"]|['"]$/g, "");
  const md = v.match(/\]\(([^)]+)\)/) || v.match(/^\[([^\]]+)\]/);
  if (md) v = md[1];
  v = v.replace(/^(https?):\/(?!\/)/i, "$1://");
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  v = v.replace(/\/+$/, "").replace(/\/api$/i, "");
  return v;
};

const getApiUrl = () => {
  const base = normaliseApiUrl(import.meta.env.VITE_API_URL);
  if (typeof window !== "undefined" && base) return `${base}/api`;
  return "http://localhost:5000/api";
};

const API = axios.create({
  baseURL: getApiUrl(),
});

// Inject current JWT token into headers for every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired or unauthorized tokens without breaking form error states
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  }
);

export default API;
