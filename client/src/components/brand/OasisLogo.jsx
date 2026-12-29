import { useId } from "react";
import PropTypes from "prop-types";
import { cn } from "@/lib/utils";

export const BRAND = {
  name: "Oasis",
  fullName: "Oasis Property Management",
  tagline: "Homes, rent and repairs in one place",
};

/**
 * The Oasis mark: a home under a desert sun, with an arched doorway and water
 * below. Drawn in SVG so it stays sharp at any size and follows the theme.
 */
export const OasisMark = ({ className, title }) => {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`oasis-tile-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--logo-tile, var(--primary))" />
          <stop offset="1" stopColor="color-mix(in oklch, var(--logo-tile, var(--primary)), black 32%)" />
        </linearGradient>
        <linearGradient id={`oasis-water-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--logo-sand, var(--oasis-sand, #efdcb0))" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--logo-sand, var(--oasis-sand, #efdcb0))" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#oasis-tile-${id})`} />
      <path d="M0 35h48v0a13 13 0 0 1 -13 13H13A13 13 0 0 1 0 35z" fill={`url(#oasis-water-${id})`} opacity="0.32" />
      <circle cx="35.5" cy="12.5" r="3.4" fill="var(--logo-sand, var(--oasis-sand, #efdcb0))" />
      <path d="M9.5 23.5 24 11l14.5 12.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 21.5V33.5h19V21.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.6 33.5v-5.2a3.4 3.4 0 0 1 6.8 0v5.2z" fill="var(--logo-sand, var(--oasis-sand, #efdcb0))" />
      <path d="M8 40.2c2.7-2 5.3-2 8 0s5.3 2 8 0 5.3-2 8 0 5.3 2 8 0" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
};

OasisMark.propTypes = { className: PropTypes.string, title: PropTypes.string };

const OasisLogo = ({ size = "md", showText = true, subtitle = "Property Management", className, inverted = false }) => {
  const box = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-14 w-14" }[size];
  const word = { sm: "text-[15px]", md: "text-[17px]", lg: "text-2xl" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <OasisMark className={cn("shrink-0 drop-shadow-sm", box)} />
      {showText && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className={cn("truncate font-heading font-extrabold tracking-tight", word, inverted ? "text-white" : "text-foreground")}>
            {BRAND.name}
          </span>
          {subtitle && (
            <span className={cn("truncate text-[10.5px] font-semibold uppercase tracking-[0.16em]", inverted ? "text-white/70" : "text-muted-foreground")}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

OasisLogo.propTypes = {
  size: PropTypes.oneOf(["sm", "md", "lg"]),
  showText: PropTypes.bool,
  subtitle: PropTypes.string,
  className: PropTypes.string,
  inverted: PropTypes.bool,
};

export default OasisLogo;
