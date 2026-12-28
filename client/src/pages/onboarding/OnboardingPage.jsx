import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building,
  CheckCircle2,
  Clock,
  Hourglass,
  Loader2,
  MapPin,
  Smartphone,
  UserCheck,
  XCircle,
} from "lucide-react";

import API from "@/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { PageIntro } from "@/components/oasis/primitives";
import { KENYA_REGIONS } from "@/data/kenyaLocations";
import { apiError, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const ALL_COUNTIES = KENYA_REGIONS.flatMap((r) => r.counties).sort();

const PAYOUT = {
  mpesa_paybill: "M-Pesa Paybill",
  mpesa_till: "M-Pesa Till (Buy Goods)",
  bank: "Bank account",
  not_set: "Decide later",
};

const STEPS = ["About you", "Where you work", "Getting paid", "Review"];

const StatusBanner = ({ ob, role }) => {
  if (ob.status === "pending")
    return (
      <Card className="flex-row items-start gap-3 rounded-2xl border-amber-500/30 bg-amber-500/5 p-4">
        <Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="text-sm">
          <p className="font-semibold text-foreground">Submitted {formatDate(ob.submittedAt)}, waiting for approval</p>
          <p className="text-muted-foreground">
            An Oasis admin checks your details{role === "agent" ? ", including your EARB number," : ""} and you'll get a
            notification. You can still browse homes and edit your details.
          </p>
        </div>
      </Card>
    );
  if (ob.status === "rejected")
    return (
      <Card className="flex-row items-start gap-3 rounded-2xl border-rose-500/30 bg-rose-500/5 p-4">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div className="text-sm">
          <p className="font-semibold text-foreground">Some details need changing</p>
          <p className="text-muted-foreground">{ob.reviewNote || "Please check your details and submit again."}</p>
        </div>
      </Card>
    );
  if (ob.status === "approved")
    return (
      <Card className="flex-row items-start gap-3 rounded-2xl border-emerald-500/30 bg-emerald-500/5 p-4">
        <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm">
          <p className="font-semibold text-foreground">You're approved</p>
          <p className="text-muted-foreground">You can list homes, add tenants and collect rent.</p>
        </div>
      </Card>
    );
  return null;
};

const OnboardingPage = () => {
  const { user, refreshUser } = useAuth();
  const role = user?.role;
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [ob, setOb] = useState({});
  const [form, setForm] = useState({
    businessName: "",
    licenceNumber: "",
    counties: [],
    unitCount: "",
    payoutMethod: "mpesa_paybill",
    payoutReference: "",
    about: "",
  });

  useEffect(() => {
    API.get("/onboarding/me")
      .then(({ data }) => {
        const o = data.data.onboarding || {};
        setOb(o);
        setForm((f) => ({
          ...f,
          businessName: o.businessName || "",
          licenceNumber: o.licenceNumber || "",
          counties: o.counties || [],
          unitCount: o.unitCount ? String(o.unitCount) : "",
          payoutMethod: o.payoutMethod && o.payoutMethod !== "not_set" ? o.payoutMethod : "mpesa_paybill",
          payoutReference: o.payoutReference || "",
          about: o.about || "",
        }));
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleCounty = (c) =>
    setForm((f) => ({ ...f, counties: f.counties.includes(c) ? f.counties.filter((x) => x !== c) : [...f.counties, c] }));

  const stepValid = useMemo(
    () => [
      Boolean(form.businessName.trim()) && (role !== "agent" || Boolean(form.licenceNumber.trim())),
      form.counties.length > 0,
      true,
      true,
    ],
    [form, role]
  );

  const save = async (submit) => {
    setBusy(true);
    try {
      const { data } = await API.put("/onboarding/me", { ...form, unitCount: Number(form.unitCount) || 0, submit });
      setOb(data.data.onboarding);
      await refreshUser();
      toast.success(data.message || (submit ? "Submitted. We'll let you know once you're approved." : "Saved."));
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (!["landlord", "agent"].includes(role)) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Card className="gap-3 rounded-2xl p-6">
          <h1 className="text-lg font-semibold">Onboarding is for landlords and agents</h1>
          <p className="text-sm text-muted-foreground">Your account is set up as a {role}. Nothing more to do here.</p>
          <Button asChild variant="outline" className="w-fit">
            <Link to="/">Browse homes</Link>
          </Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const approved = ob.status === "approved";

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={role === "agent" ? UserCheck : Building}
        title={role === "agent" ? "Set up your agency" : "Set up your landlord account"}
        description="Renters on Oasis see that every landlord and agent has been checked. It takes about two minutes."
      />
      <StatusBanner ob={ob} role={role} />

      {!approved && (
        <>
          <ol className="grid grid-cols-4 gap-2" aria-label="Onboarding steps">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => i <= step && setStep(i)}
                  className="flex w-full flex-col items-start gap-1.5 text-left"
                  aria-current={i === step ? "step" : undefined}
                >
                  <span className={cn("h-1.5 w-full rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
                  <span className={cn("text-[11px] font-medium sm:text-xs", i === step ? "text-foreground" : "text-muted-foreground")}>
                    {i + 1}. {s}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <Card className="gap-5 rounded-2xl p-5 sm:p-6">
            {step === 0 && (
              <>
                <div className="grid gap-1.5">
                  <Label htmlFor="o-name">{role === "agent" ? "Agency name" : "Your name or company"}</Label>
                  <Input id="o-name" value={form.businessName} onChange={set("businessName")} placeholder={role === "agent" ? "E.g. Otieno Realty" : "E.g. Kamau Homes"} />
                </div>
                {role === "agent" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="o-earb">EARB practising number</Label>
                    <Input id="o-earb" value={form.licenceNumber} onChange={set("licenceNumber")} placeholder="From your Estate Agents Registration Board certificate" />
                    <p className="text-xs text-muted-foreground">We check this against the EARB register before approving.</p>
                  </div>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor="o-about">About you (optional)</Label>
                  <Textarea id="o-about" rows={3} maxLength={600} value={form.about} onChange={set("about")} placeholder="What you own or manage, and for how long" />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid gap-1.5 sm:max-w-xs">
                  <Label htmlFor="o-units">How many units {role === "agent" ? "do you manage" : "do you own"}?</Label>
                  <Input id="o-units" type="number" min="0" inputMode="numeric" value={form.unitCount} onChange={set("unitCount")} />
                </div>
                <fieldset>
                  <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                    <MapPin className="h-4 w-4 text-primary" /> Counties you work in
                  </legend>
                  <div className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-border p-2">
                    {ALL_COUNTIES.map((c) => {
                      const on = form.counties.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleCounty(c)}
                          aria-pressed={on}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-xs transition-colors",
                            on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
                          )}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{form.counties.length} selected</p>
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid gap-1.5 sm:max-w-sm">
                  <Label htmlFor="o-pay">Where tenants pay rent</Label>
                  <NativeSelect id="o-pay" icon={Smartphone} value={form.payoutMethod} onChange={set("payoutMethod")}>
                    {Object.entries(PAYOUT).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                {form.payoutMethod !== "not_set" && (
                  <div className="grid gap-1.5 sm:max-w-sm">
                    <Label htmlFor="o-ref">
                      {form.payoutMethod === "mpesa_paybill" ? "Paybill number" : form.payoutMethod === "mpesa_till" ? "Till number" : "Bank and branch"}
                    </Label>
                    <Input id="o-ref" value={form.payoutReference} onChange={set("payoutReference")} />
                    <p className="text-xs text-muted-foreground">
                      Only the business number tenants pay to. Never enter a PIN or password here.
                    </p>
                  </div>
                )}
                <div className="flex gap-2.5 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                  For now, tenants pay as usual and enter their M-Pesa code on Oasis for you to confirm. Automatic M-Pesa
                  collection is the next step on the roadmap.
                </div>
              </>
            )}

            {step === 3 && (
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">{role === "agent" ? "Agency" : "Name"}</dt>
                  <dd className="font-medium">{form.businessName || "—"}</dd>
                </div>
                {role === "agent" && (
                  <div>
                    <dt className="text-xs text-muted-foreground">EARB number</dt>
                    <dd className="font-medium">{form.licenceNumber || "—"}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-muted-foreground">Units</dt>
                  <dd className="font-medium">{form.unitCount || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Counties</dt>
                  <dd className="font-medium">{form.counties.join(", ") || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Rent paid to</dt>
                  <dd className="font-medium">
                    {PAYOUT[form.payoutMethod]}
                    {form.payoutReference ? ` · ${form.payoutReference}` : ""}
                  </dd>
                </div>
              </dl>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Button variant="ghost" className="gap-1.5" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" disabled={busy} onClick={() => save(false)}>
                  Save for later
                </Button>
                {step < STEPS.length - 1 ? (
                  <Button className="gap-1.5" disabled={!stepValid[step]} onClick={() => setStep((s) => s + 1)}>
                    Next <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button className="gap-1.5" disabled={busy || !stepValid[0] || !stepValid[1]} onClick={() => save(true)}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    {ob.status === "pending" ? "Update and resubmit" : "Submit for approval"}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </>
      )}

      {approved && (
        <Card className="gap-4 rounded-2xl p-5">
          <div>
            <h2 className="font-semibold text-foreground">Where tenants pay rent</h2>
            <p className="text-sm text-muted-foreground">
              Tenants see these verified details in their Rent tab. A change is checked by an Oasis admin before tenants see it,
              because a swapped Paybill is a common rent scam.
            </p>
          </div>
          {ob.payoutChange?.requestedAt && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-foreground">
              <Hourglass className="h-4 w-4 text-amber-600" /> Change to {PAYOUT[ob.payoutChange.method]} {ob.payoutChange.reference} is
              waiting for approval. Tenants still see {PAYOUT[ob.payoutMethod]} {ob.payoutReference}.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="grid gap-1.5">
              <Label htmlFor="o-pay2">Method</Label>
              <NativeSelect id="o-pay2" value={form.payoutMethod} onChange={set("payoutMethod")}>
                {Object.entries(PAYOUT).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="o-ref2">Number</Label>
              <Input id="o-ref2" value={form.payoutReference} onChange={set("payoutReference")} />
            </div>
            <Button disabled={busy} onClick={() => save(false)}>
              Save
            </Button>
          </div>
        </Card>
      )}

      {approved && (
        <div className="flex flex-wrap gap-2">
          <Button asChild className="gap-2">
            <Link to="/add">Add your first listing</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/agent-dashboard">Go to portfolio</Link>
          </Button>
        </div>
      )}
    </div>
  );
};

export default OnboardingPage;
