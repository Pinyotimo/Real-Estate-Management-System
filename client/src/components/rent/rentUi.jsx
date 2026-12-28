import PropTypes from "prop-types";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Pill } from "@/components/oasis/primitives";
import { formatDate, formatKES, formatPeriod } from "@/lib/format";
import { cn } from "@/lib/utils";

export const PAYMENT_TYPES = {
  rent: "Rent",
  deposit: "Deposit",
  utility: "Water / electricity",
  service_charge: "Service charge",
  deposit_refund: "Deposit refund",
};

export const PAYMENT_METHODS = { mpesa: "M-Pesa", bank: "Bank", cash: "Cash", card: "Card", paystack: "Paystack (test)" };

const PAYOUT_LABEL = { mpesa_paybill: "M-Pesa Paybill", mpesa_till: "M-Pesa Till", bank: "Bank account" };

/** Where rent should go, only from payment details an admin has checked. */
export const PayToNotice = ({ payTo, className }) =>
  payTo ? (
    <div className={cn("flex gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm", className)}>
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <div>
        <p className="font-medium text-foreground">
          Pay to {PAYOUT_LABEL[payTo.method] || payTo.method} <span className="font-mono">{payTo.reference}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          Checked by Oasis for {payTo.name}. Never pay to a number sent by text or WhatsApp.
          {payTo.changePending ? " A change to these details is waiting for an admin check, so keep using these until it is approved." : ""}
        </p>
      </div>
    </div>
  ) : (
    <div className={cn("flex gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm", className)}>
      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p className="text-xs text-muted-foreground">
        This landlord has no checked payment details yet. Pay by card in the app, or ask them in person before sending money.
      </p>
    </div>
  );

PayToNotice.propTypes = { payTo: PropTypes.object, className: PropTypes.string };

export const PaymentStatus = ({ status }) => {
  if (status === "pending")
    return (
      <Pill tone="warn">
        <Clock className="h-3 w-3" /> Awaiting confirmation
      </Pill>
    );
  if (status === "rejected")
    return (
      <Pill tone="bad">
        <XCircle className="h-3 w-3" /> Not matched
      </Pill>
    );
  return (
    <Pill tone="good">
      <CheckCircle2 className="h-3 w-3" /> Confirmed
    </Pill>
  );
};
PaymentStatus.propTypes = { status: PropTypes.string };

export const balanceTone = (ledger) => (ledger.balance > 0 ? "bad" : ledger.credit > 0 ? "good" : "good");

export const BalanceText = ({ ledger, className }) => (
  <span className={cn(ledger.balance > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400", className)}>
    {ledger.balance > 0 ? formatKES(ledger.balance) : ledger.credit > 0 ? `${formatKES(ledger.credit)} credit` : "Up to date"}
  </span>
);
BalanceText.propTypes = { ledger: PropTypes.object.isRequired, className: PropTypes.string };

const STATE = {
  paid: { label: "Paid", tone: "good" },
  partial: { label: "Part paid", tone: "warn" },
  unpaid: { label: "Unpaid", tone: "bad" },
};

export const StatementTable = ({ ledger }) => {
  if (!ledger.statement?.length) {
    return <p className="text-sm text-muted-foreground">No rent has been due yet on this lease.</p>;
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Month</th>
            <th className="hidden px-3 py-2 font-medium sm:table-cell">Due</th>
            <th className="px-3 py-2 text-right font-medium">Rent</th>
            <th className="px-3 py-2 text-right font-medium">Paid</th>
            <th className="px-3 py-2 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {ledger.statement.map((row) => (
            <tr key={row.period} className="bg-card">
              <td className="px-3 py-2.5 font-medium whitespace-nowrap text-foreground">
                <span className="sm:hidden">{formatPeriod(row.period, true)}</span>
                <span className="hidden sm:inline">{formatPeriod(row.period)}</span>
              </td>
              <td className="hidden px-3 py-2.5 text-muted-foreground sm:table-cell">{formatDate(row.dueDate)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatKES(row.amount)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{formatKES(row.paid)}</td>
              <td className="px-3 py-2.5 text-right">
                <Pill tone={STATE[row.state].tone}>{STATE[row.state].label}</Pill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
StatementTable.propTypes = { ledger: PropTypes.object.isRequired };

export const PaymentList = ({ payments, actions }) => (
  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
    {payments.map((p) => (
      <li key={p._id} className="flex flex-col gap-2 bg-card px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold tabular-nums text-foreground">{formatKES(p.amount)}</span>
            <span className="text-xs text-muted-foreground">{PAYMENT_TYPES[p.paymentType] || p.paymentType}</span>
            <PaymentStatus status={p.status} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDate(p.paidAt || p.createdAt)} · {PAYMENT_METHODS[p.paymentMethod] || p.paymentMethod}
            {p.reference ? ` · ${p.reference}` : ""}
            {p.note ? ` · ${p.note}` : ""}
          </p>
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions(p)}</div>}
      </li>
    ))}
  </ul>
);
PaymentList.propTypes = { payments: PropTypes.array.isRequired, actions: PropTypes.func };
