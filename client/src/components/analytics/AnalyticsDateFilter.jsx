import PropTypes from "prop-types";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { RANGE_OPTIONS } from "./chartTheme";

/** 7D / 30D / 3M / 6M / 12M switch. Arrow keys move between options. */
const AnalyticsDateFilter = ({ value, onChange, className }) => {
  const onKey = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const i = RANGE_OPTIONS.findIndex((o) => o.value === value);
    const next = RANGE_OPTIONS[(i + (e.key === "ArrowRight" ? 1 : RANGE_OPTIONS.length - 1)) % RANGE_OPTIONS.length];
    onChange(next.value);
    e.currentTarget.querySelector(`[data-value="${next.value}"]`)?.focus();
  };
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <CalendarDays className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden />
      <div role="radiogroup" aria-label="Time range" onKeyDown={onKey} className="inline-flex rounded-xl border border-border bg-card p-1">
        {RANGE_OPTIONS.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.long}
              title={o.long}
              data-value={o.value}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(o.value)}
              className={cn(
                "min-w-11 rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
AnalyticsDateFilter.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired, className: PropTypes.string };

export default AnalyticsDateFilter;
