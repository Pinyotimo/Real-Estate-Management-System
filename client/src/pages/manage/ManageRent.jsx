import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  Clock,
  Coins,
  Info,
  Plus,
  Search,
  ShieldCheck,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState, PageIntro, Pill, Segmented, Stat } from "@/components/oasis/primitives";
import { BalanceText, PaymentList, StatementTable } from "@/components/rent/rentUi";
import RecordPaymentDialog from "@/components/rent/RecordPaymentDialog";
import { apiError, formatDate, formatKES } from "@/lib/format";
import { useManaged } from "./useManaged";

const ManageRent = () => {
  const { data, loading, error, reload } = useManaged("/rent/manage");
  const [view, setView] = useState("all");
  const [q, setQ] = useState("");
  const [payLease, setPayLease] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const leases = useMemo(() => data?.leases || [], [data]);
  const totals = data?.totals;
  const detail = leases.find((l) => l._id === detailId) || null;
  const setDetail = (l) => setDetailId(l ? l._id : null);
  const pending = useMemo(
    () =>
      leases.flatMap((l) =>
        l.payments.filter((p) => p.status === "pending").map((p) => ({ ...p, lease: l }))
      ),
    [leases]
  );

  const filtered = leases.filter((l) => {
    if (view === "arrears" && !(l.ledger.balance > 0)) return false;
    if (view === "deposits" && !(l.ledger.depositOutstanding > 0)) return false;
    if (!q.trim()) return true;
    const hay = `${l.tenant?.name} ${l.property?.title} ${l.unitLabel} ${l.property?.estate}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const review = async (payment, decision) => {
    const note = decision === "reject" ? window.prompt("Why couldn't you match it? The tenant will see this.") : undefined;
    if (decision === "reject" && note === null) return;
    setBusyId(payment._id);
    try {
      await API.put(`/rent/payments/${payment._id}/review`, { decision, note });
      toast.success(decision === "confirm" ? "Payment confirmed." : "Payment marked as not matched.");
      reload();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={Wallet}
        title="Rent & deposits"
        description="Balances per tenant and unit, worked out from the lease and the payments you've confirmed."
      />

      {error && (
        <Card className="flex-row items-center gap-2 rounded-2xl border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" /> {error}
        </Card>
      )}

      {totals && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={TrendingUp} label="Rent expected each month" value={formatKES(totals.expected)} hint={`${leases.length} active lease${leases.length === 1 ? "" : "s"}`} />
          <Stat icon={Coins} tone="good" label="Collected this month" value={formatKES(totals.collectedThisMonth)} />
          <Stat icon={AlertTriangle} tone={totals.arrears ? "bad" : "good"} label="Arrears" value={formatKES(totals.arrears)} hint={`${leases.filter((l) => l.ledger.balance > 0).length} tenants owe rent`} />
          <Stat icon={ShieldCheck} label="Deposits held" value={formatKES(totals.depositsHeld)} hint={totals.depositsOutstanding ? `${formatKES(totals.depositsOutstanding)} still owed` : "All deposits paid"} />
        </div>
      )}

      {pending.length > 0 && (
        <Card className="gap-3 rounded-2xl border-amber-500/30 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-amber-600" /> {pending.length} payment{pending.length > 1 ? "s" : ""} to confirm
          </h2>
          <p className="text-xs text-muted-foreground">
            Check each code against your M-Pesa statement or bank before confirming. Confirmed payments update the tenant's
            balance straight away.
          </p>
          <PaymentList
            payments={pending}
            actions={(p) => (
              <>
                <span className="mr-1 hidden self-center text-xs text-muted-foreground md:inline">
                  {p.lease.tenant?.name} · {p.lease.property?.title}
                </span>
                <Button size="sm" variant="outline" className="gap-1" disabled={busyId === p._id} onClick={() => review(p, "reject")}>
                  <X className="h-3.5 w-3.5" /> Not matched
                </Button>
                <Button size="sm" className="gap-1" disabled={busyId === p._id} onClick={() => review(p, "confirm")}>
                  <Check className="h-3.5 w-3.5" /> Confirm
                </Button>
              </>
            )}
          />
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          ariaLabel="Filter leases"
          value={view}
          onChange={setView}
          options={[
            { value: "all", label: "All tenants", count: leases.length },
            { value: "arrears", label: "Owing rent", count: leases.filter((l) => l.ledger.balance > 0).length },
            { value: "deposits", label: "Deposit owed", count: leases.filter((l) => l.ledger.depositOutstanding > 0).length },
          ]}
        />
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tenant, unit or property" className="h-10 pl-9" aria-label="Search leases" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={leases.length ? "No tenants match" : "No tenants yet"}
          body={leases.length ? "Try another filter." : "Add a tenant to a unit from your Portfolio and their rent shows up here."}
        />
      ) : (
        <>
          {/* Phone: cards */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((l) => (
              <Card key={l._id} className="gap-2 rounded-2xl p-4" onClick={() => setDetail(l)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{l.tenant?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {l.property?.title}
                      {l.unitLabel ? ` · ${l.unitLabel}` : ""}
                    </p>
                  </div>
                  <BalanceText ledger={l.ledger} className="text-sm font-semibold" />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatKES(l.ledger.rent)}/mo · due {formatDate(l.ledger.nextDueDate, { day: "numeric", month: "short" })}</span>
                  {l.ledger.pendingCount > 0 && <Pill tone="warn">{l.ledger.pendingCount} to confirm</Pill>}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-1 gap-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPayLease(l);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Record payment
                </Button>
              </Card>
            ))}
          </div>

          {/* Laptop: table */}
          <Card className="hidden overflow-hidden rounded-2xl p-0 md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 text-right font-medium">Rent</th>
                  <th className="px-4 py-3 text-right font-medium">Balance</th>
                  <th className="px-4 py-3 font-medium">Deposit</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Next due</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((l) => (
                  <tr key={l._id} className="cursor-pointer bg-card transition-colors hover:bg-muted/40" onClick={() => setDetail(l)}>
                    <td className="px-4 py-3">
                      <p className="font-medium whitespace-nowrap text-foreground">{l.tenant?.name}</p>
                      <p className="text-xs text-muted-foreground">{l.tenant?.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-56 truncate text-foreground">{l.property?.title}</p>
                      <p className="text-xs text-muted-foreground">{l.unitLabel ? `Unit ${l.unitLabel}` : l.property?.estate}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{formatKES(l.ledger.rent)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      <BalanceText ledger={l.ledger} />
                      {l.ledger.pendingCount > 0 && (
                        <span className="mt-0.5 block text-[11px] font-normal text-amber-600">{formatKES(l.ledger.pendingAmount)} pending</span>
                      )}
                    </td>
                    <td className="w-40 px-4 py-3">
                      <Progress
                        value={l.ledger.depositRequired ? (l.ledger.depositHeld / l.ledger.depositRequired) * 100 : 100}
                        className="h-1.5"
                        indicatorClassName={l.ledger.depositOutstanding ? "bg-amber-500" : "bg-emerald-500"}
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {formatKES(l.ledger.depositHeld, { compact: true })} of {formatKES(l.ledger.depositRequired, { compact: true })}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(l.ledger.nextDueDate, { day: "numeric", month: "short" })}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPayLease(l);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Payment
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <Card className="flex-row gap-3 rounded-2xl bg-muted/40 p-4 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Live M-Pesa collection (an STK prompt on the tenant's phone and automatic matching from your Paybill) isn't switched
          on yet. Until it is, tenants enter their M-Pesa code and you confirm it here.
        </p>
      </Card>

      <RecordPaymentDialog open={Boolean(payLease)} onOpenChange={(o) => !o && setPayLease(null)} lease={payLease} mode="manager" onRecorded={reload} />

      <Sheet open={Boolean(detail)} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="overflow-y-auto sm:max-w-xl">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.tenant?.name}</SheetTitle>
                <SheetDescription>
                  {detail.property?.title}
                  {detail.unitLabel ? ` · Unit ${detail.unitLabel}` : ""} · since {formatDate(detail.startDate)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-5 pb-6">
                <div className="grid grid-cols-2 gap-3">
                  <Stat label="Balance" value={<BalanceText ledger={detail.ledger} />} />
                  <Stat label="Deposit held" value={formatKES(detail.ledger.depositHeld)} hint={`${formatKES(detail.ledger.depositRequired)} required`} />
                </div>
                <Button className="w-full gap-2" onClick={() => setPayLease(detail)}>
                  <Plus className="h-4 w-4" /> Record a payment
                </Button>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Statement</h3>
                  <StatementTable ledger={detail.ledger} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Payments</h3>
                  {detail.payments.length ? (
                    <PaymentList payments={detail.payments} />
                  ) : (
                    <p className="text-sm text-muted-foreground">No payments yet.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default ManageRent;
