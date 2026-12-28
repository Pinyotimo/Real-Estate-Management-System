import { useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CalendarCheck, Check, ClipboardList, Download, FileCheck2, KeyRound, Loader2, Search, ShieldCheck, UserCheck, Wallet } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { apiError, formatKES } from "@/lib/format";
import { downloadHouseRulesPDF } from "@/lib/exporters";
import { cn } from "@/lib/utils";

const CHECK_ITEMS = [
  "Keys and gate cards",
  "Doors and locks",
  "Windows and burglar proofing",
  "Taps, sinks and drains",
  "Toilet and shower",
  "Lights and sockets",
  "Walls, floors and ceiling",
  "Water meter reading",
  "Electricity token meter number",
];

export const tenantSteps = ({ user, lease, viewings }) => {
  const viewed = viewings.some((v) => ["confirmed", "completed"].includes(v.status)) || Boolean(lease);
  return [
    { key: "account", label: "Create your account", done: Boolean(user) },
    { key: "view", label: "View a home in person", done: viewed },
    { key: "lease", label: "Get added to your unit by the landlord or agent", done: Boolean(lease) },
    { key: "rules", label: "Read and accept the house rules", done: Boolean(lease?.rulesAcceptedAt) },
    { key: "deposit", label: "Pay the deposit", done: Boolean(lease) && lease.ledger.depositOutstanding === 0 && lease.ledger.depositRequired > 0 },
    { key: "rent", label: "Pay your first month's rent", done: Boolean(lease) && lease.ledger.rentPaid > 0 },
    { key: "checklist", label: "Do the move-in checklist", done: Boolean(lease?.moveInConfirmedAt) },
  ];
};

const ICONS = { account: UserCheck, view: CalendarCheck, lease: KeyRound, rules: FileCheck2, deposit: ShieldCheck, rent: Wallet, checklist: ClipboardList };

const GettingStarted = ({ user, lease, viewings, onChanged, onPay }) => {
  const steps = tenantSteps({ user, lease, viewings });
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const [busy, setBusy] = useState(false);
  const [checklist, setChecklist] = useState(() =>
    (lease?.moveInChecklist?.length ? lease.moveInChecklist : CHECK_ITEMS.map((item) => ({ item, ok: true, note: "" }))).map((c) => ({ ...c }))
  );

  const save = async (body, msg) => {
    setBusy(true);
    try {
      await API.put(`/rent/leases/${lease._id}/move-in`, body);
      toast.success(msg);
      onChanged?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const detail = (key) => {
    if (key === "view")
      return (
        <Button asChild size="sm" variant="outline" className="gap-1.5">
          <Link to="/">
            <Search className="h-3.5 w-3.5" /> Find a home
          </Link>
        </Button>
      );
    if (key === "lease")
      return <p className="text-xs text-muted-foreground">Once you agree terms after a viewing, your landlord or agent adds you to the unit with your email.</p>;
    if (key === "rules" && lease)
      return (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => downloadHouseRulesPDF({ property: lease.property, tenantName: user?.name, unitLabel: lease.unitLabel })}>
            <Download className="h-3.5 w-3.5" /> Download rules (PDF)
          </Button>
          <Button size="sm" disabled={busy} onClick={() => save({ acceptRules: true }, "Thanks for reading the house rules.")}>
            I've read them
          </Button>
        </div>
      );
    if ((key === "deposit" || key === "rent") && lease)
      return (
        <Button size="sm" className="gap-1.5" onClick={onPay}>
          <Wallet className="h-3.5 w-3.5" /> Pay {key === "deposit" ? formatKES(lease.ledger.depositOutstanding) : formatKES(lease.ledger.rent)}
        </Button>
      );
    if (key === "checklist" && lease)
      return (
        <div className="grid gap-2">
          <p className="text-xs text-muted-foreground">
            Note anything broken or missing before you settle in. This protects your deposit at move-out.
          </p>
          <ul className="grid gap-1.5">
            {checklist.map((c, i) => (
              <li key={c.item} className="grid grid-cols-[auto_1fr] items-center gap-2 sm:grid-cols-[auto_12rem_1fr]">
                <button
                  type="button"
                  aria-pressed={c.ok}
                  aria-label={`${c.item}: ${c.ok ? "fine" : "has an issue"}`}
                  onClick={() => setChecklist((l) => l.map((x, j) => (j === i ? { ...x, ok: !x.ok } : x)))}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                    c.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  )}
                >
                  {c.ok ? "Fine" : "Issue"}
                </button>
                <span className="text-sm">{c.item}</span>
                <Input
                  className="col-span-2 h-8 sm:col-span-1"
                  value={c.note || ""}
                  onChange={(e) => setChecklist((l) => l.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                  placeholder={c.ok ? "Note (optional)" : "What's wrong?"}
                  aria-label={`${c.item} note`}
                />
              </li>
            ))}
          </ul>
          <Button size="sm" className="w-fit" disabled={busy} onClick={() => save({ checklist, confirm: true }, "Checklist sent to your landlord or agent.")}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Submit checklist
          </Button>
        </div>
      );
    return null;
  };

  return (
    <div className="space-y-4">
      <Card className="gap-3 rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground">Your move-in steps</h2>
          <span className="text-sm text-muted-foreground">
            {done} of {steps.length} done
          </span>
        </div>
        <Progress value={(done / steps.length) * 100} />
      </Card>
      <ol className="space-y-3">
        {steps.map((s, i) => {
          const Icon = ICONS[s.key];
          const isNext = next?.key === s.key;
          return (
            <li key={s.key}>
              <Card className={cn("gap-3 rounded-2xl p-4", isNext && "border-primary/40 ring-1 ring-primary/20")}>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      s.done ? "bg-emerald-500 text-white" : isNext ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {s.done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Step {i + 1}</p>
                    <p className={cn("font-medium", s.done ? "text-muted-foreground line-through decoration-1" : "text-foreground")}>{s.label}</p>
                  </div>
                </div>
                {!s.done && isNext && <div className="pl-12">{detail(s.key)}</div>}
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

GettingStarted.propTypes = {
  user: PropTypes.object,
  lease: PropTypes.object,
  viewings: PropTypes.array.isRequired,
  onChanged: PropTypes.func,
  onPay: PropTypes.func,
};

export default GettingStarted;
