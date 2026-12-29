import PropTypes from "prop-types";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Small building blocks shared by the tenant portal and the manager pages.

export const PageIntro = ({ icon: Icon, title, description, actions, className }) => (
  <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
    <div className="min-w-0">
      <h1 className="flex items-center gap-3 font-display text-3xl font-normal leading-tight text-foreground sm:text-4xl">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-cream text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
        {title}
      </h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);
PageIntro.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  actions: PropTypes.node,
  className: PropTypes.string,
};

const TONES = {
  default: "bg-primary/10 text-primary",
  good: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warn: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  bad: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  muted: "bg-muted text-muted-foreground",
};

export const Stat = ({ icon: Icon, label, value, hint, tone = "default", className, children }) => (
  <Card className={cn("gap-2 rounded-2xl p-4", className)}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {Icon && (
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      )}
    </div>
    <div className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{value}</div>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    {children}
  </Card>
);
Stat.propTypes = {
  icon: PropTypes.elementType,
  label: PropTypes.node.isRequired,
  value: PropTypes.node.isRequired,
  hint: PropTypes.node,
  tone: PropTypes.oneOf(Object.keys(TONES)),
  className: PropTypes.string,
  children: PropTypes.node,
};

export const EmptyState = ({ icon: Icon, title, body, action, className }) => (
  <Card className={cn("items-center gap-3 rounded-2xl border-dashed p-8 text-center", className)}>
    {Icon && (
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="h-6 w-6" />
      </span>
    )}
    <h3 className="text-base font-semibold text-foreground">{title}</h3>
    {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
    {action}
  </Card>
);
EmptyState.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.node.isRequired,
  body: PropTypes.node,
  action: PropTypes.node,
  className: PropTypes.string,
};

export const Pill = ({ tone = "muted", children, className }) => (
  <span
    className={cn(
      "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-semibold whitespace-nowrap",
      TONES[tone],
      className
    )}
  >
    {children}
  </span>
);
Pill.propTypes = { tone: PropTypes.oneOf(Object.keys(TONES)), children: PropTypes.node, className: PropTypes.string };

// Segmented tab bar that scrolls sideways on phones.
export const Segmented = ({ value, onChange, options, className, ariaLabel }) => (
  <div
    role="tablist"
    aria-label={ariaLabel}
    className={cn("flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 [scrollbar-width:none]", className)}
  >
    {options.map((o) => {
      const active = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            active ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {o.icon && <o.icon className="h-4 w-4" />}
          {o.label}
          {o.count > 0 && (
            <span
              className={cn(
                "rounded-full px-1.5 text-[10px] font-bold",
                active ? "bg-primary-foreground/20" : "bg-muted text-foreground"
              )}
            >
              {o.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
Segmented.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  options: PropTypes.arrayOf(PropTypes.object).isRequired,
  className: PropTypes.string,
  ariaLabel: PropTypes.string,
};
