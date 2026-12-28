import { formatKES } from "@/lib/format";

// One place for chart colours and formatting, so every chart reads as one system.
// Colours are CSS variables (see index.css), validated for colour-blind separation
// in both light and dark mode, so charts follow the theme without repainting.
export const C = {
  teal: "var(--chart-teal)",
  violet: "var(--chart-violet)",
  amber: "var(--chart-amber)",
  red: "var(--chart-red)",
  neutral: "var(--chart-neutral)",
  neutralStrong: "var(--chart-neutral-strong)",
  grid: "var(--border)",
  axis: "var(--muted-foreground)",
  surface: "var(--card)",
};

export const AXIS = { tickLine: false, axisLine: false, fontSize: 12, stroke: C.axis };
export const GRID = { vertical: false, stroke: C.grid, strokeOpacity: 0.7 };

export const kesShort = (n) => {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(v) >= 1e3) return `${Math.round(v / 1e3)}K`;
  return String(Math.round(v));
};
export const kes = (n) => formatKES(n);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-12" → "Dec", "2026-12-21" → "21 Dec"; long form adds the year / "Week of".
export const periodLabel = (key, bucket, long = false) => {
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  if (!d) return long ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1];
  const day = `${d} ${MONTHS[m - 1]}`;
  if (!long) return day;
  return bucket === "week" ? `Week of ${day} ${y}` : `${day} ${y}`;
};

export const RANGE_OPTIONS = [
  { value: "7d", label: "7D", long: "Last 7 days" },
  { value: "30d", label: "30D", long: "Last 30 days" },
  { value: "3m", label: "3M", long: "Last 3 months" },
  { value: "6m", label: "6M", long: "Last 6 months" },
  { value: "12m", label: "12M", long: "Last 12 months" },
];
export const rangeLong = (key) => RANGE_OPTIONS.find((r) => r.value === key)?.long || "";

export const STATUS = {
  occupied: { label: "Occupied", color: C.teal },
  available: { label: "Vacant", color: C.neutral },
  reserved: { label: "Reserved", color: C.amber },
  unavailable: { label: "Unavailable", color: C.neutralStrong },
};
