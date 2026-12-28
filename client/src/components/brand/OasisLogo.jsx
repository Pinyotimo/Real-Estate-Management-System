import PropTypes from "prop-types";
import { Palmtree } from "lucide-react";
import { cn } from "@/lib/utils";

export const BRAND = {
  name: "Oasis",
  fullName: "Oasis Property Management",
  tagline: "Homes, rent and repairs in one place",
};

const OasisLogo = ({ size = "md", showText = true, subtitle = "Property Management", className, inverted = false }) => {
  const box = { sm: "h-8 w-8 rounded-lg", md: "h-10 w-10 rounded-xl", lg: "h-12 w-12 rounded-2xl" }[size];
  const icon = { sm: "h-4 w-4", md: "h-5 w-5", lg: "h-6 w-6" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-primary to-[color-mix(in_oklch,var(--primary),black_25%)] text-primary-foreground shadow-sm",
          box
        )}
        aria-hidden="true"
      >
        <Palmtree className={icon} strokeWidth={2.2} />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-[color-mix(in_oklch,var(--oasis-sand,#e9d8b4),transparent_35%)]" />
      </span>
      {showText && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className={cn("truncate text-[15px] font-bold tracking-tight", inverted ? "text-white" : "text-foreground")}>
            {BRAND.name}
          </span>
          {subtitle && (
            <span className={cn("truncate text-[10.5px] font-semibold uppercase tracking-[0.14em]", inverted ? "text-white/70" : "text-muted-foreground")}>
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
