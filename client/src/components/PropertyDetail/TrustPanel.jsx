import { useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Download, Eye, Flag, Landmark, Loader2, LockKeyhole, ShieldAlert, ShieldCheck } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/format";
import { downloadHouseRulesPDF } from "@/lib/exporters";

export const REPORT_REASONS = {
  asked_payment_before_viewing: "Asked me to pay before viewing",
  fake_or_scam: "Looks fake or like a scam",
  already_let: "Already let or not available",
  wrong_details: "Wrong price, photos or details",
  duplicate: "Duplicate listing",
  unsafe: "Unsafe or misleading",
  other: "Something else",
};

const TrustPanel = ({ property }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("asked_payment_before_viewing");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await API.post("/reports", { propertyId: property._id, reason, details });
      setSent(true);
      setOpen(false);
      toast.success("Thanks. An Oasis admin will look at this listing.");
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="gap-4 rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${property.verifiedLister ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>
          {property.verifiedLister ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
        </span>
        <div className="text-sm">
          <p className="font-semibold text-foreground">{property.verifiedLister ? "Verified lister" : "Lister not verified yet"}</p>
          <p className="text-muted-foreground">
            {property.verifiedLister
              ? "An Oasis admin checked this landlord or agent before the listing went live."
              : "Take extra care and never send money before you have viewed the home."}
          </p>
        </div>
      </div>

      <ul className="space-y-2 rounded-xl bg-muted/50 p-3 text-xs text-foreground">
        {[
          [Eye, "Never pay a deposit, booking or viewing fee before you've seen the home in person."],
          [Landmark, "Pay only to the Paybill, Till or bank shown in your Oasis account, never to a personal number from a call or WhatsApp."],
          [LockKeyhole, "Oasis staff will never ask for your M-Pesa PIN or password."],
        ].map(([Icon, text]) => (
          <li key={text} className="flex gap-2">
            <Icon className="mt-px h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => downloadHouseRulesPDF({ property })}>
          <Download className="h-3.5 w-3.5" /> House rules
        </Button>
        {user ? (
          <Button variant="ghost" size="sm" className="gap-1.5 text-destructive" disabled={sent} onClick={() => setOpen(true)}>
            <Flag className="h-3.5 w-3.5" /> {sent ? "Reported" : "Report listing"}
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm" className="gap-1.5 text-destructive">
            <Link to="/login" state={{ from: location }}>
              <Flag className="h-3.5 w-3.5" /> Report listing
            </Link>
          </Button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Report this listing</DialogTitle>
              <DialogDescription>Reports go to the Oasis admin team. The lister doesn't see who reported.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor="rep-reason">What's wrong?</Label>
              <NativeSelect id="rep-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                {Object.entries(REPORT_REASONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="rep-details">Details (optional)</Label>
              <Textarea
                id="rep-details"
                rows={4}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="What happened? Leave out PINs or passwords."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="gap-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

TrustPanel.propTypes = { property: PropTypes.object.isRequired };

export default TrustPanel;
