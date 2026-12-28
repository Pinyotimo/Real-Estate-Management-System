import PropTypes from "prop-types";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Card frame every chart sits in: title, one line of context, controls, body. */
const ChartPanel = ({ title, subtitle, actions, legend, children, className, empty, emptyTitle = "No data for this period", emptyBody }) => (
  <section className={cn("flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5", className)}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
    {legend}
    {empty ? (
      <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-6 py-8 text-center">
        <BarChart3 className="h-6 w-6 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
        {emptyBody && <p className="max-w-xs text-xs text-muted-foreground">{emptyBody}</p>}
      </div>
    ) : (
      children
    )}
  </section>
);
ChartPanel.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.node,
  actions: PropTypes.node,
  legend: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
  empty: PropTypes.bool,
  emptyTitle: PropTypes.string,
  emptyBody: PropTypes.string,
};

/** Small pill switch for a chart's own metric (e.g. Income / Rent / Demand). */
export const MetricSwitch = ({ value, onChange, options, label }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-muted p-0.5">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="radio"
        aria-checked={value === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          "rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          value === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);
MetricSwitch.propTypes = { value: PropTypes.string, onChange: PropTypes.func, options: PropTypes.array, label: PropTypes.string };

export default ChartPanel;
