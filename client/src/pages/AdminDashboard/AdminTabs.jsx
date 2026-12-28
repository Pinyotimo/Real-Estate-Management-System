import PropTypes from "prop-types";
import { ClipboardList, LayoutDashboard, Building2, UserX, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/** Underline tabs for the admin sections. Scrolls sideways on small screens; arrow keys move focus. */
const AdminTabs = ({ activeTab, onTabChange, counts = {} }) => {
  const tabs = [
    { id: "analytics", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "Users", count: counts.users, icon: Users },
    { id: "suspended", label: "Suspended", count: counts.suspended, icon: UserX, alert: counts.suspended > 0 },
    { id: "properties", label: "Properties", count: counts.properties, icon: Building2 },
    { id: "audit", label: "Audit log", count: counts.audit, icon: ClipboardList },
  ];
  const onKey = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const i = tabs.findIndex((t) => t.id === activeTab);
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    onTabChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div role="tablist" aria-label="Admin sections" onKeyDown={onKey} className="flex min-w-max gap-1 border-b border-border">
        {tabs.map(({ id, label, count, icon: Icon, alert }) => {
          const on = activeTab === id;
          return (
            <button
              key={id}
              id={`tab-${id}`}
              role="tab"
              type="button"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onTabChange(id)}
              className={cn(
                "relative -mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4", on ? "text-primary" : "")} aria-hidden />
              {label}
              {typeof count === "number" && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                    alert ? "bg-destructive/12 text-destructive" : on ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
AdminTabs.propTypes = { activeTab: PropTypes.string.isRequired, onTabChange: PropTypes.func.isRequired, counts: PropTypes.object };

export default AdminTabs;
