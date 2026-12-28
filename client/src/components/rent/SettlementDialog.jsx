import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError, formatKES } from "@/lib/format";

/**
 * Manager side of the deposit at move-out.
 * mode "propose": list deductions, tenant then agrees or disputes.
 * mode "refund": record that the agreed refund was paid out.
 */
const SettlementDialog = ({ open, onOpenChange, lease, mode, onDone }) => {
  const held = lease?.ledger?.depositHeld || 0;
  const [rows, setRows] = useState([]);
  const [moveOut, setMoveOut] = useState("");
  const [method, setMethod] = useState("mpesa");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !lease) return;
    const existing = lease.depositSettlement?.deductions || [];
    setRows(existing.length ? existing.map((d) => ({ reason: d.reason, amount: String(d.amount) })) : []);
    setMoveOut(lease.moveOutDate ? String(lease.moveOutDate).slice(0, 10) : "");
    setReference("");
  }, [open, lease]);

  if (!lease) return null;
  const total = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const refund = held - total;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "propose") {
        await API.put(`/rent/leases/${lease._id}/settlement`, {
          deductions: rows.filter((r) => r.reason.trim() && Number(r.amount) > 0).map((r) => ({ reason: r.reason, amount: Number(r.amount) })),
          moveOutDate: moveOut || undefined,
        });
        toast.success("Sent to the tenant to agree.");
      } else {
        await API.put(`/rent/leases/${lease._id}/settlement/refund`, { method, reference });
        toast.success("Refund recorded and the unit is marked vacant.");
      }
      onOpenChange(false);
      onDone?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{mode === "propose" ? "Settle the deposit" : "Record the deposit refund"}</DialogTitle>
            <DialogDescription>
              {lease.tenant?.name} · {lease.property?.title}
              {lease.unitLabel ? ` · Unit ${lease.unitLabel}` : ""}. Deposit held {formatKES(held)}.
            </DialogDescription>
          </DialogHeader>

          {mode === "propose" ? (
            <>
              <div className="grid gap-1.5">
                <Label htmlFor="s-out">Move-out date</Label>
                <Input id="s-out" type="date" value={moveOut} onChange={(e) => setMoveOut(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Deductions (leave empty for a full refund)</Label>
                {rows.map((r, i) => (
                  <div key={i} className="grid grid-cols-[1fr_7rem_auto] gap-2">
                    <Input
                      value={r.reason}
                      onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)))}
                      placeholder="e.g. Repaint bedroom"
                      aria-label="Reason"
                    />
                    <Input
                      type="number"
                      min="1"
                      inputMode="numeric"
                      value={r.amount}
                      onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))}
                      placeholder="KES"
                      aria-label="Amount"
                    />
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={() => setRows((l) => l.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" className="w-fit gap-1.5" onClick={() => setRows((l) => [...l, { reason: "", amount: "" }])}>
                  <Plus className="h-3.5 w-3.5" /> Add deduction
                </Button>
              </div>
              <div className="flex justify-between rounded-xl bg-muted/50 p-3 text-sm">
                <span>Refund to tenant</span>
                <span className={`font-bold tabular-nums ${refund < 0 ? "text-destructive" : ""}`}>{formatKES(refund)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Keep photos or receipts for each deduction. The tenant sees this list and can dispute it, and it stays on record.
              </p>
            </>
          ) : (
            <>
              <div className="flex justify-between rounded-xl bg-muted/50 p-3 text-sm">
                <span>Agreed refund</span>
                <span className="font-bold tabular-nums">{formatKES(lease.depositSettlement?.refundAmount)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="r-method">Paid by</Label>
                  <NativeSelect id="r-method" value={method} onChange={(e) => setMethod(e.target.value)}>
                    <option value="mpesa">M-Pesa</option>
                    <option value="bank">Bank</option>
                    <option value="cash">Cash</option>
                  </NativeSelect>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="r-ref">Reference</Label>
                  <Input id="r-ref" value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="M-Pesa or bank ref" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">This ends the lease and lists the unit as vacant again.</p>
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || (mode === "propose" && refund < 0)}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} {mode === "propose" ? "Send to tenant" : "Record refund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

SettlementDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  lease: PropTypes.object,
  mode: PropTypes.oneOf(["propose", "refund"]).isRequired,
  onDone: PropTypes.func,
};

export default SettlementDialog;
