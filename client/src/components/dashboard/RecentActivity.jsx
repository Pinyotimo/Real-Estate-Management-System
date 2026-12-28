import PropTypes from "prop-types";
import { Activity, AlertTriangle, CheckCircle2 } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The newest entries from the audit trail. */
const RecentActivity = ({ logs, onShowAll, className }) => (
  <section className={cn("flex flex-col rounded-2xl border border-border bg-card", className)}>
    <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
      <div>
        <h3 className="text-[15px] font-semibold text-foreground">Recent activity</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">From the audit trail</p>
      </div>
      {onShowAll && (
        <button type="button" onClick={onShowAll} className="text-xs font-medium text-primary hover:underline">
          Full audit log
        </button>
      )}
    </header>
    {logs.length === 0 ? (
      <p className="px-5 py-10 text-center text-sm text-muted-foreground">Nothing recorded yet.</p>
    ) : (
      <ol className="mt-2 divide-y divide-border">
        {logs.map((l) => {
          const Icon = l.status === "failed" ? AlertTriangle : l.status === "warning" ? Activity : CheckCircle2;
          return (
            <li key={l._id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
              <Icon
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  l.status === "failed" ? "text-[var(--chart-red)]" : l.status === "warning" ? "text-[var(--chart-amber)]" : "text-primary"
                )}
                aria-label={l.status}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground">
                  <span className="font-medium">{l.actorName}</span> <span className="text-muted-foreground">{String(l.action).replace(/_/g, " ").toLowerCase()}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {String(l.module || "System").toLowerCase()} · {timeAgo(l.createdAt)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    )}
  </section>
);
RecentActivity.propTypes = { logs: PropTypes.array.isRequired, onShowAll: PropTypes.func, className: PropTypes.string };

export default RecentActivity;
