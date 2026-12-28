import PropTypes from "prop-types";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A headline figure. `value` null means the data can't answer it yet,
 * which shows as a dash with `emptyHint`, never as a zero.
 */
const AnalyticsSummaryCard = ({ icon: Icon, label, value, format = (v) => v, hint, change, changeLabel, tone = "default", emptyHint = "Not enough data yet", className }) => {
  const missing = value === null || value === undefined;
  const up = typeof change === "number" && change >= 0;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2.5 rounded-2xl border border-border bg-card p-3.5 sm:gap-3 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span
            className={cn(
              "hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl min-[420px]:flex",
              tone === "danger" ? "bg-[color-mix(in_oklch,var(--chart-red)_16%,transparent)] text-[var(--chart-red)]" :
              tone === "warn" ? "bg-[color-mix(in_oklch,var(--chart-amber)_16%,transparent)] text-[var(--chart-amber)]" :
              "bg-primary/12 text-primary"
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
          </span>
        )}
      </div>
      <p className={cn("truncate text-xl font-bold tracking-tight tabular-nums sm:text-[26px]", missing ? "text-muted-foreground" : "text-foreground")}>
        {missing ? "—" : format(value)}
      </p>
      <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {typeof change === "number" && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold tabular-nums",
              up ? "bg-primary/12 text-primary" : "bg-[color-mix(in_oklch,var(--chart-red)_14%,transparent)] text-[var(--chart-red)]"
            )}
          >
            {up ? <TrendingUp className="h-3.5 w-3.5" aria-hidden /> : <TrendingDown className="h-3.5 w-3.5" aria-hidden />}
            {up ? "+" : ""}
            {change}%
          </span>
        )}
        <span className="line-clamp-2">{missing ? emptyHint : changeLabel || hint}</span>
      </div>
    </div>
  );
};
AnalyticsSummaryCard.propTypes = {
  icon: PropTypes.elementType,
  label: PropTypes.string.isRequired,
  value: PropTypes.number,
  format: PropTypes.func,
  hint: PropTypes.node,
  change: PropTypes.number,
  changeLabel: PropTypes.string,
  tone: PropTypes.oneOf(["default", "warn", "danger"]),
  emptyHint: PropTypes.string,
  className: PropTypes.string,
};

export default AnalyticsSummaryCard;
