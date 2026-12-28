import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Clock,
  CreditCard,
  Download,
  FileText,
  Flag,
  Heart,
  Home,
  KeyRound,
  Phone,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
  Wrench,
  XCircle,
} from "lucide-react";

import API from "@/api";
import { useAuth } from "@/context/AuthContext";
import { useFavourites } from "@/context/FavouritesContext";
import PropertyArt from "@/components/property/PropertyArt";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { NativeSelect } from "@/components/ui/native-select";
import { EmptyState, PageIntro, Pill, Segmented, Stat } from "@/components/oasis/primitives";
import { BalanceText, PaymentList, PayToNotice, StatementTable } from "@/components/rent/rentUi";
import PaystackCheckout from "@/components/rent/PaystackCheckout";
import DepositSettlementCard from "@/components/rent/DepositSettlementCard";
import GettingStarted, { tenantSteps } from "@/components/tenant/GettingStarted";
import { downloadCSV, downloadHouseRulesPDF, downloadViewingICS } from "@/lib/exporters";
import RecordPaymentDialog from "@/components/rent/RecordPaymentDialog";
import ReportRepairDialog from "@/components/repairs/ReportRepairDialog";
import { RepairCard } from "@/components/repairs/repairUi";
import { apiError, formatDate, formatKES } from "@/lib/format";

const TABS = ["overview", "start", "rent", "repairs", "viewings"];

const VIEWING_STATUS = {
  requested: { label: "Requested", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "good" },
  rescheduled: { label: "New time offered", tone: "default" },
  declined: { label: "Declined", tone: "bad" },
  completed: { label: "Viewed", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

const SLOT = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

const TenantDashboard = () => {
  const { user } = useAuth();
  const { count: savedCount } = useFavourites();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "overview";

  const [leases, setLeases] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [viewings, setViewings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaseId, setLeaseId] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [payMode, setPayMode] = useState("simulation");
  const [repairOpen, setRepairOpen] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [r, m, v] = await Promise.all([API.get("/rent/my"), API.get("/repairs/mine"), API.get("/viewings/mine")]);
      setLeases(r.data.data || []);
      setPayMode(r.data.paystackMode === "test" ? "test" : "simulation");
      setRepairs(m.data.data || []);
      setViewings(v.data.data || []);
    } catch (err) {
      setError(apiError(err, "We couldn't load your home. Check your connection."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Back from Paystack's checkout: ?reference=... Confirm it with the server, then tidy the address.
  useEffect(() => {
    const ref = params.get("reference") || params.get("trxref");
    if (!ref) return;
    const ours = sessionStorage.getItem("oasis-paystack-ref");
    const next = new URLSearchParams(params);
    next.delete("reference");
    next.delete("trxref");
    setParams(next, { replace: true });
    if (ours !== ref) return;
    sessionStorage.removeItem("oasis-paystack-ref");
    API.post("/rent/paystack/verify", { reference: ref })
      .then(({ data }) => {
        const st = data.data.status;
        if (st === "success") toast.success("Payment confirmed (Paystack test mode). Your balance is updated.");
        else if (st === "pending") toast.info("Paystack is still processing this payment. Refresh in a minute.");
        else toast.error("The payment didn't go through. Nothing was recorded.");
        load();
      })
      .catch((err) => toast.error(apiError(err)));
    // run once on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lease = useMemo(() => leases.find((l) => l._id === leaseId) || leases[0], [leases, leaseId]);
  const openRepairs = repairs.filter((r) => !["closed"].includes(r.status));
  const upcomingViewings = viewings.filter((v) => ["requested", "confirmed", "rescheduled"].includes(v.status));
  const setTab = (t) => setParams(t === "overview" ? {} : { tab: t });

  const cancelViewing = async (v) => {
    try {
      await API.put(`/viewings/${v._id}`, { status: "cancelled" });
      toast.success("Viewing cancelled.");
      load();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const updateRepair = (updated) => setRepairs((list) => list.map((r) => (r._id === updated._id ? updated : r)));

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const firstName = (user?.name || "").split(" ")[0];
  const steps = tenantSteps({ user, lease, viewings });
  const stepsLeft = steps.filter((x) => !x.done).length;

  const exportStatement = () => {
    const rows = [
      ...lease.ledger.statement.map((m) => ({ kind: "Rent charge", date: m.period, amount: m.amount, status: m.state, outstanding: m.outstanding, ref: "" })),
      ...lease.payments.map((p) => ({
        kind: `Payment: ${p.paymentType}`,
        date: formatDate(p.paidAt || p.createdAt),
        amount: p.amount,
        status: p.status,
        outstanding: "",
        ref: p.reference || "",
      })),
    ];
    downloadCSV(`oasis-statement-${(lease.unitLabel || "home").replace(/\W+/g, "-")}`, [
      { key: "kind", label: "Type" },
      { key: "date", label: "Month or date" },
      { key: "amount", label: "Amount (KES)" },
      { key: "status", label: "Status" },
      { key: "outstanding", label: "Still owed (KES)" },
      { key: "ref", label: "Reference" },
    ], rows);
  };

  const ledger = lease?.ledger;
  const manager = lease?.assignedBy;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={KeyRound}
        title={firstName ? `Karibu, ${firstName}` : "My home"}
        description={
          lease
            ? `${lease.property?.title}${lease.unitLabel ? ` · Unit ${lease.unitLabel}` : ""}`
            : "Find a home, book viewings and keep track of everything here."
        }
        actions={
          <>
            {leases.length > 1 && (
              <NativeSelect aria-label="Choose home" value={lease?._id} onChange={(e) => setLeaseId(e.target.value)} className="w-56">
                {leases.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.property?.title}
                  </option>
                ))}
              </NativeSelect>
            )}
            <Button variant="outline" size="icon-lg" onClick={load} aria-label="Refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </>
        }
      />

      {error && (
        <Card className="flex-row items-center gap-3 rounded-2xl border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" /> {error}
        </Card>
      )}

      <Segmented
        ariaLabel="My home sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview", icon: Home },
          { value: "start", label: "Getting started", icon: Flag, count: stepsLeft || undefined },
          { value: "rent", label: "Rent & deposit", icon: Wallet, count: ledger?.pendingCount },
          { value: "repairs", label: "Repairs", icon: Wrench, count: openRepairs.length },
          { value: "viewings", label: "Viewings", icon: CalendarCheck, count: upcomingViewings.length },
        ]}
      />

      {tab === "overview" && (
        <div className="space-y-6">
          {lease ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Stat
                  icon={Wallet}
                  tone={ledger.balance > 0 ? "bad" : "good"}
                  label="Rent balance"
                  value={<BalanceText ledger={ledger} />}
                  hint={ledger.overdueMonths ? `${ledger.overdueMonths} month${ledger.overdueMonths > 1 ? "s" : ""} not fully paid` : "Thank you for paying on time"}
                />
                <Stat
                  icon={CalendarDays}
                  label="Next rent due"
                  value={ledger.nextDueDate ? formatDate(ledger.nextDueDate, { day: "numeric", month: "short" }) : "—"}
                  hint={`${formatKES(ledger.rent)} a month`}
                />
                <Stat
                  icon={ShieldCheck}
                  tone={ledger.depositOutstanding > 0 ? "warn" : "good"}
                  label="Deposit held"
                  value={formatKES(ledger.depositHeld)}
                  hint={ledger.depositOutstanding > 0 ? `${formatKES(ledger.depositOutstanding)} still to pay` : `Of ${formatKES(ledger.depositRequired)} required`}
                >
                  <Progress
                    value={ledger.depositRequired ? (ledger.depositHeld / ledger.depositRequired) * 100 : 100}
                    className="mt-1 h-1.5"
                  />
                </Stat>
                <Stat
                  icon={Wrench}
                  tone={openRepairs.some((r) => r.priority === "urgent") ? "bad" : "default"}
                  label="Open repairs"
                  value={openRepairs.length}
                  hint={openRepairs[0] ? openRepairs[0].title : "Nothing outstanding"}
                />
              </div>

              {ledger.pendingCount > 0 && (
                <Card className="flex-row items-center gap-3 rounded-2xl border-amber-500/30 bg-amber-500/5 p-4 text-sm">
                  <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    {formatKES(ledger.pendingAmount)} is waiting for your landlord or agent to confirm. Your balance updates once
                    they do.
                  </span>
                </Card>
              )}

              {lease.depositSettlement?.status && lease.depositSettlement.status !== "none" && (
                <DepositSettlementCard lease={lease} onChanged={load} />
              )}

              {stepsLeft > 0 && (
                <Card className="flex-row flex-wrap items-center gap-3 rounded-2xl border-primary/25 bg-primary/5 p-4 text-sm">
                  <Flag className="h-4 w-4 shrink-0 text-primary" />
                  <span className="flex-1">
                    Next step: <strong>{steps.find((x) => !x.done)?.label}</strong>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => setTab("start")}>
                    See all steps
                  </Button>
                </Card>
              )}

              <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <Card className="gap-0 overflow-hidden rounded-2xl p-0">
                  <div className="relative flex aspect-[16/7] items-center justify-center bg-gradient-to-br from-primary/15 to-[color-mix(in_oklch,var(--oasis-sand,var(--accent)),transparent_30%)]">
                    <PropertyArt
                      seed={String(lease.property?._id || "home")}
                      houseType={lease.property?.houseType}
                      className="absolute inset-0 h-full w-full"
                    />
                    {lease.property?.images?.[0] && (
                      <img
                        src={lease.property.images[0]}
                        alt={lease.property.title}
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    )}
                  </div>
                  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-semibold text-foreground">{lease.property?.title}</h2>
                      <p className="text-xs text-muted-foreground">
                        {[lease.property?.estate, lease.property?.county].filter(Boolean).join(", ")} · Since{" "}
                        {formatDate(lease.startDate, { month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button className="gap-2" onClick={() => setCardOpen(true)}>
                        <CreditCard className="h-4 w-4" /> Pay now
                      </Button>
                      <Button variant="outline" className="gap-2" onClick={() => setRepairOpen(true)}>
                        <Wrench className="h-4 w-4" /> Report repair
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card className="gap-3 rounded-2xl p-4">
                  <h2 className="text-sm font-semibold text-foreground">Your property manager</h2>
                  {manager ? (
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                        {manager.name?.[0]}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{manager.name}</p>
                        <p className="text-xs capitalize text-muted-foreground">{manager.role}</p>
                      </div>
                      {manager.phone && (
                        <Button asChild variant="outline" size="sm" className="ml-auto gap-1.5">
                          <a href={`tel:${manager.phone}`}>
                            <Phone className="h-3.5 w-3.5" /> Call
                          </a>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not set yet.</p>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button asChild variant="secondary" size="sm" className="gap-1.5">
                      <Link to="/favourites">
                        <Heart className="h-3.5 w-3.5" /> Saved ({savedCount})
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" size="sm" className="gap-1.5">
                      <Link to="/">
                        <Search className="h-3.5 w-3.5" /> Browse homes
                      </Link>
                    </Button>
                  </div>
                </Card>
              </div>
            </>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="gap-3 rounded-2xl p-5 md:col-span-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-semibold">You're not renting through Oasis yet</h2>
                <p className="text-sm text-muted-foreground">
                  Browse homes and request viewings. Once a landlord or agent adds you to a unit, your rent balance, deposit
                  and repairs show up here.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild className="gap-2">
                    <Link to="/">
                      <Search className="h-4 w-4" /> Browse homes
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="gap-2">
                    <Link to="/favourites">
                      <Heart className="h-4 w-4" /> Saved homes ({savedCount})
                    </Link>
                  </Button>
                </div>
              </Card>
              <Stat icon={CalendarCheck} label="Upcoming viewings" value={upcomingViewings.length} hint="See the Viewings tab" />
            </div>
          )}
        </div>
      )}

      {tab === "start" && (
        <GettingStarted user={user} lease={lease} viewings={viewings} onChanged={load} onPay={() => setCardOpen(true)} />
      )}

      {tab === "rent" &&
        (lease ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat icon={Wallet} tone={ledger.balance > 0 ? "bad" : "good"} label="Balance" value={<BalanceText ledger={ledger} />} hint={`Charged ${formatKES(ledger.rentCharged)} · Paid ${formatKES(ledger.rentPaid)}`} />
              <Stat
                icon={CalendarDays}
                label="Next due"
                value={ledger.nextDueDate ? formatDate(ledger.nextDueDate, { day: "numeric", month: "short" }) : "—"}
                hint={ledger.nextDueAmount ? `${formatKES(ledger.nextDueAmount)} by then, including any balance` : undefined}
              />
              <Stat icon={ShieldCheck} label="Deposit" value={`${formatKES(ledger.depositHeld)} held`} hint={`${formatKES(ledger.depositRequired)} required`}>
                <Progress value={ledger.depositRequired ? (ledger.depositHeld / ledger.depositRequired) * 100 : 100} className="mt-1 h-1.5" />
              </Stat>
            </div>

            {lease.depositSettlement?.status && lease.depositSettlement.status !== "none" && (
              <DepositSettlementCard lease={lease} onChanged={load} />
            )}

            <PayToNotice payTo={lease.payTo} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Monthly statement</h2>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="gap-1.5" onClick={exportStatement}>
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => downloadHouseRulesPDF({ property: lease.property, tenantName: user?.name, unitLabel: lease.unitLabel })}
                >
                  <FileText className="h-3.5 w-3.5" /> House rules
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setPayOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Record a payment
                </Button>
                <Button size="sm" className="gap-1.5" onClick={() => setCardOpen(true)}>
                  <CreditCard className="h-3.5 w-3.5" /> Pay now
                </Button>
              </div>
            </div>
            <StatementTable ledger={ledger} />

            <h2 className="text-base font-semibold">Payments and receipts</h2>
            {lease.payments.length ? (
              <PaymentList payments={lease.payments} />
            ) : (
              <EmptyState icon={ReceiptText} title="No payments yet" body="Payments you record, and ones your landlord records, appear here." />
            )}
          </div>
        ) : (
          <EmptyState icon={Wallet} title="No lease yet" body="Your rent and deposit appear here once a landlord or agent adds you to a unit." />
        ))}

      {tab === "repairs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {openRepairs.length ? `${openRepairs.length} open` : "Nothing open"} · {repairs.length} in total
            </p>
            <Button className="gap-2" disabled={!leases.length} onClick={() => setRepairOpen(true)}>
              <Plus className="h-4 w-4" /> Report a repair
            </Button>
          </div>
          {repairs.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {repairs.map((r) => (
                <RepairCard key={r._id} repair={r} viewer="tenant" onChanged={updateRepair} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Wrench}
              title={leases.length ? "No repairs reported" : "No home yet"}
              body={leases.length ? "Something broken? Report it and follow progress here." : "You can report repairs once you rent a unit through Oasis."}
            />
          )}
        </div>
      )}

      {tab === "viewings" && (
        <div className="space-y-3">
          {viewings.length ? (
            viewings.map((v) => {
              const st = VIEWING_STATUS[v.status];
              const open = ["requested", "confirmed", "rescheduled"].includes(v.status);
              return (
                <Card key={v._id} className="flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {v.property?.images?.[0] && (
                      <img src={v.property.images[0]} alt="" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/properties/${v.property?._id}`} className="font-semibold text-foreground hover:text-primary">
                        {v.property?.title || "Home removed"}
                      </Link>
                      <Pill tone={st.tone}>{st.label}</Pill>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(v.confirmedFor || v.preferredDate, { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                      {SLOT[v.timeSlot]} · {formatKES(v.property?.price)}
                      {v.property?.listingType === "For Rent" ? "/mo" : ""}
                    </p>
                    {v.managerNote && <p className="mt-1 text-sm text-foreground">“{v.managerNote}”</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm" className="gap-1">
                      <Link to={`/properties/${v.property?._id}`}>
                        View <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {v.status === "confirmed" && (
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => downloadViewingICS(v)}>
                        <CalendarPlus className="h-3.5 w-3.5" /> Calendar
                      </Button>
                    )}
                    {open && (
                      <Button variant="ghost" size="sm" className="gap-1 text-destructive" onClick={() => cancelViewing(v)}>
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="No viewings yet"
              body="Open any home and tap Request a viewing."
              action={
                <Button asChild className="gap-2">
                  <Link to="/">
                    <Search className="h-4 w-4" /> Browse homes
                  </Link>
                </Button>
              }
            />
          )}
        </div>
      )}

      <PaystackCheckout open={cardOpen} onOpenChange={setCardOpen} lease={lease} onPaid={load} mode={payMode} />
      <RecordPaymentDialog open={payOpen} onOpenChange={setPayOpen} lease={lease} mode="tenant" onRecorded={load} />
      {leases.length > 0 && (
        <ReportRepairDialog
          open={repairOpen}
          onOpenChange={setRepairOpen}
          leases={leases}
          onCreated={(r) => {
            setRepairs((list) => [r, ...list]);
            setTab("repairs");
          }}
        />
      )}
    </div>
  );
};

export default TenantDashboard;
