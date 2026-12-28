import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { CheckCircle2, CreditCard, FlaskConical, Loader2, Lock, XCircle } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError, formatKES } from "@/lib/format";
import { PAYMENT_TYPES } from "./rentUi";

/**
 * Paystack checkout in TEST MODE. It walks through the same steps as a real
 * Paystack payment (start checkout → pay → verify) but no card is charged and
 * no card details are collected. Swap the simulated step for Paystack's inline
 * popup once live keys are set up.
 */
const isPaystackCheckout = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "checkout.paystack.com" || u.hostname.endsWith(".paystack.com"));
  } catch {
    return false;
  }
};

const PaystackCheckout = ({ open, onOpenChange, lease, onPaid, mode = "simulation" }) => {
  const ledger = lease?.ledger;
  const [stage, setStage] = useState("form"); // form | checkout | done | failed
  const [amount, setAmount] = useState("");
  const [paymentType, setPaymentType] = useState("rent");
  const [intent, setIntent] = useState(null);
  const [busy, setBusy] = useState(false);

  // Reset only when the dialog opens, not when the balance refreshes after paying.
  const wasOpen = useRef(false);
  useEffect(() => {
    const opening = open && !wasOpen.current;
    wasOpen.current = open;
    if (!opening) return;
    setStage("form");
    setIntent(null);
    setPaymentType("rent");
    setAmount(ledger ? String(ledger.balance > 0 ? ledger.balance : ledger.rent) : "");
  }, [open, ledger]);

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await API.post("/rent/paystack/initialize", { assignmentId: lease._id, amount: Number(amount), paymentType });
      if (data.data.mode === "test") {
        if (!isPaystackCheckout(data.data.authorizationUrl)) throw new Error("Paystack didn't return a checkout page.");
        sessionStorage.setItem("oasis-paystack-ref", data.data.reference);
        window.location.assign(data.data.authorizationUrl);
        return;
      }
      setIntent(data.data);
      setStage("checkout");
    } catch (err) {
      toast.error(err.response ? apiError(err) : err.message);
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  const finish = async (outcome) => {
    setBusy(true);
    try {
      const { data } = await API.post("/rent/paystack/verify", { reference: intent.reference, outcome });
      if (data.data.status === "success") {
        setStage("done");
        onPaid?.();
      } else setStage("failed");
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (!lease) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" /> Pay by card
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
              <FlaskConical className="h-3 w-3" /> Test mode
            </span>
          </DialogTitle>
          <DialogDescription>
            {mode === "test"
              ? "You'll go to Paystack's test checkout. Use a Paystack test card or test M-Pesa number. No real money moves."
              : "This is a Paystack simulation for testing. No card is charged and no money moves."}
          </DialogDescription>
        </DialogHeader>

        {stage === "form" && (
          <form onSubmit={start} className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="ps-type">For</Label>
                <NativeSelect id="ps-type" value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
                  {Object.entries(PAYMENT_TYPES)
                    .filter(([k]) => k !== "deposit_refund")
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </NativeSelect>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ps-amount">Amount (KES)</Label>
                <Input id="ps-amount" type="number" min="1" inputMode="numeric" required value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
            </div>
            <Button type="submit" disabled={busy} className="gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} {mode === "test" ? "Continue to Paystack" : "Continue to checkout"}
            </Button>
          </form>
        )}

        {stage === "checkout" && intent && (
          <div className="grid gap-4">
            <div className="rounded-2xl border border-border bg-gradient-to-br from-[#0BA4DB]/10 to-[#011B33]/10 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-bold tracking-wide text-[#0BA4DB]">paystack</span>
                <span>Simulated checkout</span>
              </div>
              <p className="mt-3 text-2xl font-bold text-foreground">{formatKES(intent.amount)}</p>
              <p className="text-xs text-muted-foreground">
                {PAYMENT_TYPES[paymentType]} · {intent.property}
              </p>
              <p className="mt-3 rounded-lg bg-background/70 p-2 font-mono text-[11px] text-muted-foreground">Ref {intent.reference}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              In live mode the Paystack window opens here for card or M-Pesa. For testing, choose what the gateway replies.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" disabled={busy} onClick={() => finish("failed")} className="gap-1.5">
                <XCircle className="h-4 w-4" /> Simulate decline
              </Button>
              <Button disabled={busy} onClick={() => finish("success")} className="gap-1.5">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Simulate success
              </Button>
            </div>
          </div>
        )}

        {stage === "done" && (
          <div className="grid justify-items-center gap-2 py-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            <p className="font-semibold text-foreground">Test payment confirmed</p>
            <p className="text-sm text-muted-foreground">Your balance and receipts are updated. Ref {intent?.reference}</p>
            <Button className="mt-2" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        )}

        {stage === "failed" && (
          <div className="grid justify-items-center gap-2 py-4 text-center">
            <XCircle className="h-10 w-10 text-rose-500" />
            <p className="font-semibold text-foreground">Payment declined (test)</p>
            <p className="text-sm text-muted-foreground">Nothing was recorded. You can try again.</p>
            <Button className="mt-2" variant="outline" onClick={() => setStage("form")}>
              Try again
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

PaystackCheckout.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  lease: PropTypes.object,
  onPaid: PropTypes.func,
  mode: PropTypes.oneOf(["simulation", "test"]),
};

export default PaystackCheckout;
