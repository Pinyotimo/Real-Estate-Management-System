// Shared formatting for Oasis. Money is always Kenya shillings.
const kesFormatter = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

export const formatKES = (value, { compact = false } = {}) => {
  const n = Number(value) || 0;
  if (compact && Math.abs(n) >= 1000) {
    const units = [
      [1e9, "B"],
      [1e6, "M"],
      [1e3, "K"],
    ];
    const [div, suffix] = units.find(([d]) => Math.abs(n) >= d);
    return `KES ${(n / div).toFixed(n / div >= 100 ? 0 : 1).replace(/\.0$/, "")}${suffix}`;
  }
  return `KES ${kesFormatter.format(n)}`;
};

export const formatDate = (value, opts = { day: "numeric", month: "short", year: "numeric" }) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-KE", opts);
};

export const formatPeriod = (period, short = false) => {
  if (!period) return "";
  const [y, m] = period.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-KE", { month: short ? "short" : "long", year: "numeric" });
};

export const timeAgo = (value) => {
  if (!value) return "";
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} d ago`;
  return formatDate(value);
};

export const apiError = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export const isManagerRole = (role) => ["landlord", "agent", "admin"].includes(role);

export const ROLE_LABELS = {
  tenant: "Tenant",
  landlord: "Landlord",
  agent: "Agent",
  admin: "Admin",
  guest: "Guest",
};

// Ask the image host for a picture sized for where it shows, so a card on a
// phone doesn't download a full-width photo. Other hosts are left as they are.
export const sizedImage = (url, width = 640) => {
  if (!url || typeof url !== "string") return url;
  try {
    const u = new URL(url);
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("w", String(width));
      u.searchParams.set("q", "65");
      u.searchParams.set("auto", "format");
      if (!u.searchParams.has("fit")) u.searchParams.set("fit", "crop");
      return u.toString();
    }
    if (u.hostname === "res.cloudinary.com" && u.pathname.includes("/upload/") && !/\/upload\/[a-z]_/.test(u.pathname)) {
      u.pathname = u.pathname.replace("/upload/", `/upload/w_${width},c_limit,q_auto,f_auto/`);
      return u.toString();
    }
  } catch {
    /* relative or odd URLs are used as they are */
  }
  return url;
};
