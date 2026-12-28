import { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { CheckCircle2, Clock, Loader2, MessageSquareWarning, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Pill } from "@/components/oasis/primitives";
import { apiError, formatDate, formatKES } from "@/lib/format";

const STATE = {
  proposed: { label: "Waiting for the tenant", tone: "warn" },
  disputed: { label: "Disputed by the tenant", tone: "bad" },
  agreed: { label: "Agreed, refund to pay", tone: "default" },
  refunded: { label: "Refunded", tone: "good" },
};

/** Deposit settlement at move-out, as the tenant or the manager sees it. */
const DepositSettlementCard = ({ lease, viewer = "tenant", onChanged, managerActions }) => {
  const st = lease.depositSettlement;
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!st || st.status === "none") return null;
  const deducted = (st.deductions || []).reduce((a, d) => a + d.amount, 0);
  const held = lease.ledger?.depositHeld ?? st.refundAmount + deducted;

  const respond = async (agree) => {
    setBusy(true);
    try {
      await API.put(`/rent/leases/${lease._id}/settlement/respond`, { agree, note });
      toast.success(agree ? "Thanks. Your landlord or agent can now pay the refund." : "Sent. They'll get back to you.");
      onChanged?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="gap-4 rounded-2xl border-primary/25 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-foreground">
          <ShieldCheck className="h-5 w-5 text-primary" /> Deposit at move-out
        </h2>
        <Pill tone={STATE[st.status].tone}>{STATE[st.status].label}</Pill>
      </div>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Deposit held</dt>
          <dd className="font-medium tabular-nums">{formatKES(held)}</dd>
        </div>
        {(st.deductions || []).map((d, i) => (
          <div key={i} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Less: {d.reason}</dt>
            <dd className="shrink-0 font-medium tabular-nums text-rose-600">−{formatKES(d.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-dashed border-border pt-2">
          <dt className="font-semibold">Refund</dt>
          <dd className="font-bold tabular-nums">{formatKES(st.refundAmount)}</dd>
        </div>
      </dl>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="h-3.5 w-3.5" /> Proposed {formatDate(st.proposedAt)}
        {lease.moveOutDate ? ` · move-out ${formatDate(lease.moveOutDate)}` : ""}
        {st.refundedAt ? ` · refunded ${formatDate(st.refundedAt)}` : ""}
      </p>
      {st.tenantNote && (
        <p className="flex gap-2 rounded-xl bg-muted/50 p-3 text-sm">
          <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> “{st.tenantNote}”
        </p>
      )}
      {viewer === "tenant" && ["proposed", "disputed"].includes(st.status) && (
        <div className="grid gap-2">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (needed if you disagree)" aria-label="Note" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="gap-1.5" disabled={busy || !note.trim()} onClick={() => respond(false)}>
              <ThumbsDown className="h-4 w-4" /> I disagree
            </Button>
            <Button className="gap-1.5" disabled={busy} onClick={() => respond(true)}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ThumbsUp className="h-4 w-4" />} Agree to {formatKES(st.refundAmount)}
            </Button>
          </div>
        </div>
      )}
      {viewer === "tenant" && st.status === "refunded" && (
        <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> Refund recorded. Contact your landlord if it hasn't reached you.
        </p>
      )}
      {managerActions}
    </Card>
  );
};

DepositSettlementCard.propTypes = {
  lease: PropTypes.object.isRequired,
  viewer: PropTypes.oneOf(["tenant", "manager"]),
  onChanged: PropTypes.func,
  managerActions: PropTypes.node,
};

export default DepositSettlementCard;
