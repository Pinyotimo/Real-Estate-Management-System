import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ArrowRight, Wallet } from "lucide-react";
import { formatDate, formatKES } from "@/lib/format";
import { cn } from "@/lib/utils";

const TYPE = { rent: "Rent", deposit: "Deposit", utility: "Utilities", service_charge: "Service charge", deposit_refund: "Deposit refund" };
const STATE = {
  confirmed: { label: "Confirmed", cls: "bg-primary/12 text-primary" },
  pending: { label: "To check", cls: "bg-[color-mix(in_oklch,var(--chart-amber)_16%,transparent)] text-[var(--chart-amber)]" },
  rejected: { label: "Rejected", cls: "bg-[color-mix(in_oklch,var(--chart-red)_14%,transparent)] text-[var(--chart-red)]" },
};

/** The latest payments recorded against the properties you manage. */
const RecentPayments = ({ payments, className }) => (
  <section className={cn("flex flex-col rounded-2xl border border-border bg-card", className)}>
    <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
      <div>
        <h3 className="text-[15px] font-semibold text-foreground">Recent payments</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Latest recorded, any status</p>
      </div>
      <Link to="/manage/rent" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
        All payments <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </header>
    {payments.length === 0 ? (
      <p className="px-5 py-10 text-center text-sm text-muted-foreground">No payments recorded yet.</p>
    ) : (
      <ul className="mt-2 divide-y divide-border">
        {payments.map((p) => {
          const st = STATE[p.status] || STATE.confirmed;
          return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Wallet className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{p.tenant}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {TYPE[p.type] || p.type} · {p.property.split(",")[0]} · {formatDate(p.date, { day: "numeric", month: "short" })}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-sm font-semibold tabular-nums text-foreground">{formatKES(p.amount)}</span>
                <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold", st.cls)}>{st.label}</span>
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);
RecentPayments.propTypes = { payments: PropTypes.array.isRequired, className: PropTypes.string };

export default RecentPayments;
