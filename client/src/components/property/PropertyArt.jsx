import { useId } from "react";
import PropTypes from "prop-types";

// A small illustrated scene used when a listing has no photo (or it fails to load),
// so cards never show an empty grey box. The building follows the house type and the
// colours come from the theme, shifted a little per listing.
const kindOf = (houseType = "") => {
  const t = houseType.toLowerCase();
  if (/(shop|office|commercial|warehouse|business)/.test(t)) return "commercial";
  if (/(bungalow|house|villa|maisonette|townhouse|mansion)/.test(t)) return "house";
  return "apartment";
};

const hash = (s = "") => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const Windows = ({ x, y, cols, rows, w = 7, h = 8, gx = 5, gy = 6, seed }) =>
  Array.from({ length: rows * cols }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const lit = (seed >> (i % 24)) & 1;
    return <rect key={i} x={x + c * (w + gx)} y={y + r * (h + gy)} width={w} height={h} rx="1.5" fill="#fff" opacity={lit ? 0.85 : 0.35} />;
  });

const PropertyArt = ({ seed = "", houseType, label, className }) => {
  const id = useId().replace(/:/g, "");
  const h = hash(seed);
  const kind = kindOf(houseType);
  const tilt = (h % 5) - 2; // -2..2 for a little variety
  const sunX = 230 + (h % 60);
  return (
    <svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="color-mix(in oklch, var(--primary) 42%, oklch(0.97 0.04 215))" />
          <stop offset="0.75" stopColor="color-mix(in oklch, var(--oasis-sand, var(--accent)) 90%, oklch(0.98 0.03 80))" />
        </linearGradient>
        <linearGradient id={`bld-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="color-mix(in oklch, var(--primary), black 8%)" />
          <stop offset="1" stopColor="color-mix(in oklch, var(--primary), black 38%)" />
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill={`url(#sky-${id})`} />
      <circle cx={sunX} cy="58" r="26" fill="#fff" opacity="0.55" />
      <circle cx={sunX} cy="58" r="16" fill="#fff" opacity="0.8" />
      <path d={`M-10 ${168 + tilt} C70 ${150 - tilt} 150 ${150 + tilt} 330 ${160 - tilt} V240 H-10Z`} fill="color-mix(in oklch, var(--primary) 30%, white)" opacity="0.7" />
      {kind === "apartment" && (
        <g>
          <rect x="70" y="62" width="74" height="140" rx="4" fill={`url(#bld-${id})`} />
          <Windows x={80} y={74} cols={4} rows={8} seed={h} />
          <rect x="150" y="96" width="92" height="106" rx="4" fill={`url(#bld-${id})`} opacity="0.85" />
          <Windows x={160} y={108} cols={5} rows={6} seed={h >> 3} />
        </g>
      )}
      {kind === "house" && (
        <g>
          <path d="M84 130 L160 74 L236 130 Z" fill="color-mix(in oklch, var(--primary), black 40%)" />
          <rect x="98" y="126" width="124" height="76" rx="3" fill={`url(#bld-${id})`} />
          <rect x="148" y="154" width="24" height="48" rx="12" fill="color-mix(in oklch, var(--oasis-sand, var(--accent)), white 10%)" />
          <rect x="110" y="142" width="26" height="20" rx="3" fill="#fff" opacity="0.8" />
          <rect x="184" y="142" width="26" height="20" rx="3" fill="#fff" opacity="0.8" />
          <path d="M60 202 q8 -26 0 -46 q14 10 10 46z" fill="color-mix(in oklch, var(--primary), black 20%)" opacity="0.7" />
        </g>
      )}
      {kind === "commercial" && (
        <g>
          <rect x="56" y="104" width="208" height="98" rx="4" fill={`url(#bld-${id})`} />
          <rect x="56" y="104" width="208" height="18" rx="4" fill="color-mix(in oklch, var(--oasis-sand, var(--accent)), black 10%)" />
          <Windows x={70} y={134} cols={7} rows={2} w={20} h={16} gx={7} gy={10} seed={h} />
          <rect x="146" y="170" width="28" height="32" rx="2" fill="#fff" opacity="0.85" />
        </g>
      )}
      <rect y="200" width="320" height="40" fill="color-mix(in oklch, var(--primary), black 45%)" opacity="0.22" />
      {label && (
        <text x="16" y="226" fontSize="13" fontWeight="700" fill="#fff" opacity="0.9" style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {label}
        </text>
      )}
    </svg>
  );
};

Windows.propTypes = { x: PropTypes.number, y: PropTypes.number, cols: PropTypes.number, rows: PropTypes.number, w: PropTypes.number, h: PropTypes.number, gx: PropTypes.number, gy: PropTypes.number, seed: PropTypes.number };
PropertyArt.propTypes = { seed: PropTypes.string, houseType: PropTypes.string, label: PropTypes.string, className: PropTypes.string };

export default PropertyArt;
