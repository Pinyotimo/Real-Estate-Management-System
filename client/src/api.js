import axios from "axios";
import { toast } from "sonner";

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

// Open the connection to the API host early, while the page itself loads.
if (typeof document !== "undefined") {
  try {
    const origin = new URL(getApiUrl()).origin;
    if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = origin;
      link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    }
  } catch {
    /* a bad URL is reported by the first request instead */
  }
}

// The API sleeps after a quiet spell on its current hosting plan and takes up
// to a minute to wake. When a request is slow, say so once instead of leaving
// people looking at a spinner.
const WAKE_TOAST = "api-waking";
const WAKE_AFTER_MS = 4000;
let pending = 0;
let wakeTimer = null;
let wakeShown = false;

const requestStarted = () => {
  pending += 1;
  if (!wakeTimer && !wakeShown) {
    wakeTimer = setTimeout(() => {
      wakeTimer = null;
      if (pending > 0) {
        wakeShown = true;
        toast.loading("Starting Oasis up. The first load can take up to a minute.", { id: WAKE_TOAST });
      }
    }, WAKE_AFTER_MS);
  }
};

const requestEnded = () => {
  pending = Math.max(0, pending - 1);
  if (pending === 0) {
    if (wakeTimer) {
      clearTimeout(wakeTimer);
      wakeTimer = null;
    }
    toast.dismiss(WAKE_TOAST);
  }
};

// Inject current JWT token into headers for every request
API.interceptors.request.use(
  (config) => {
    requestStarted();
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    requestEnded();
    return Promise.reject(error);
  }
);

// Handle expired or unauthorized tokens without breaking form error states
API.interceptors.response.use(
  (response) => {
    requestEnded();
    return response;
  },
  (error) => {
    requestEnded();
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("oasis:user");
    }
    return Promise.reject(error);
  }
);

export default API;
