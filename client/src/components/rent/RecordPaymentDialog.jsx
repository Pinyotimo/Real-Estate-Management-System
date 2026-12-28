import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { Info, Loader2 } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError, formatKES } from "@/lib/format";
import { PAYMENT_METHODS, PAYMENT_TYPES, PayToNotice } from "./rentUi";

/**
 * Tenants: record a payment they already made (an M-Pesa code is required) so
 * the landlord or agent can confirm it.
 * Managers: record a payment they received; it counts straight away.
 */
const RecordPaymentDialog = ({ open, onOpenChange, lease, mode = "tenant", onRecorded }) => {
  const ledger = lease?.ledger;
  const suggested = ledger ? Math.max(ledger.balance > 0 ? ledger.balance : ledger.rent, 0) : "";
  const [form, setForm] = useState({ amount: "", paymentType: "rent", paymentMethod: "mpesa", reference: "", note: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm({ amount: suggested ? String(suggested) : "", paymentType: "rent", paymentMethod: "mpesa", reference: "", note: "" });
  }, [open, suggested]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isManager = mode === "manager";
  const types = Object.entries(PAYMENT_TYPES).filter(([k]) => isManager || k !== "deposit_refund");
  const needsCode = form.paymentMethod === "mpesa" && !isManager;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await API.post("/rent/payments", { assignmentId: lease._id, ...form, amount: Number(form.amount) });
      toast.success(isManager ? "Payment recorded." : "Sent for confirmation. Your balance updates once it's confirmed.");
      onOpenChange(false);
      onRecorded?.();
    } catch (err) {
      toast.error(apiError(err, "We couldn't record that payment."));
    } finally {
      setBusy(false);
    }
  };

  if (!lease) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{isManager ? "Record a payment received" : "Record a payment"}</DialogTitle>
            <DialogDescription>
              {lease.property?.title}
              {lease.unitLabel ? ` · Unit ${lease.unitLabel}` : ""}
              {isManager && lease.tenant?.name ? ` · ${lease.tenant.name}` : ""}
            </DialogDescription>
          </DialogHeader>

          {!isManager && (
            <>
              <PayToNotice payTo={lease.payTo} />
              <div className="flex gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>
                  Paid by M-Pesa or bank already? Enter the confirmation code from the SMS here so your landlord can match it.
                  To pay now in the app, use Pay by card instead.
                </p>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="p-type">For</Label>
              <NativeSelect id="p-type" value={form.paymentType} onChange={set("paymentType")}>
                {types.map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-method">Paid by</Label>
              <NativeSelect id="p-method" value={form.paymentMethod} onChange={set("paymentMethod")}>
                {Object.entries(PAYMENT_METHODS)
                  .filter(([k]) => k !== "paystack" && (isManager || k !== "cash"))
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
              </NativeSelect>
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="p-amount">Amount (KES)</Label>
            <Input
              id="p-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              required
              value={form.amount}
              onChange={set("amount")}
            />
            {ledger && form.paymentType === "rent" && (
              <p className="text-xs text-muted-foreground">
                {ledger.balance > 0 ? `Rent owed: ${formatKES(ledger.balance)}` : `Monthly rent: ${formatKES(ledger.rent)}`}
              </p>
            )}
            {ledger && form.paymentType === "deposit" && (
              <p className="text-xs text-muted-foreground">Deposit still owed: {formatKES(ledger.depositOutstanding)}</p>
            )}
          </div>

          {form.paymentMethod !== "cash" && (
            <div className="grid gap-1.5">
              <Label htmlFor="p-ref">{form.paymentMethod === "mpesa" ? "M-Pesa code" : "Reference"}</Label>
              <Input
                id="p-ref"
                value={form.reference}
                onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value.toUpperCase().replace(/\s/g, "") }))}
                placeholder={form.paymentMethod === "mpesa" ? "e.g. SLK4H7Q2XA" : "Bank slip or card reference"}
                maxLength={form.paymentMethod === "mpesa" ? 10 : 40}
                pattern={needsCode ? "[A-Z0-9]{10}" : undefined}
                title={needsCode ? "10 letters and numbers from your M-Pesa SMS" : undefined}
                required={needsCode}
                autoCapitalize="characters"
                className="font-mono tracking-wider"
              />
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="p-note">Note (optional)</Label>
            <Textarea id="p-note" rows={2} value={form.note} onChange={set("note")} placeholder="E.g. balance to follow on the 15th" />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="gap-2">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isManager ? "Record payment" : "Send for confirmation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

RecordPaymentDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  lease: PropTypes.object,
  mode: PropTypes.oneOf(["tenant", "manager"]),
  onRecorded: PropTypes.func,
};

export default RecordPaymentDialog;
