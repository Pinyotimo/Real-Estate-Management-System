import { useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Building, Check, ClipboardCheck, MapPin, UserCheck, X } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, PageIntro, Pill, Segmented } from "@/components/oasis/primitives";
import { apiError, formatDate } from "@/lib/format";
import { useManaged } from "../manage/useManaged";

const TONE = { pending: "warn", approved: "good", rejected: "bad", not_started: "muted" };
const LABEL = { pending: "Waiting", approved: "Approved", rejected: "Needs changes", not_started: "Not submitted" };
const PAYOUT = { mpesa_paybill: "Paybill", mpesa_till: "Till", bank: "Bank", not_set: "Not set" };

const Application = ({ u, onChanged }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const ob = u.onboarding || {};
  const decide = async (decision) => {
    if (decision === "reject" && !note.trim()) {
      toast.error("Add a note so they know what to fix.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await API.put(`/admin/onboarding/${u._id}`, { decision, note });
      toast.success(decision === "approve" ? `${u.name} approved.` : "Sent back with your note.");
      onChanged(data.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };
  const Icon = u.role === "agent" ? UserCheck : Building;
  return (
    <Card className="gap-3 rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{ob.businessName || u.name}</p>
            <p className="text-xs text-muted-foreground">
              <span className="capitalize">{u.role}</span> · {u.name} · {u.email} · {u.phone}
            </p>
          </div>
        </div>
        <Pill tone={TONE[ob.status] || "muted"}>{LABEL[ob.status] || ob.status}</Pill>
      </div>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
        {u.role === "agent" && (
          <div>
            <dt className="text-xs text-muted-foreground">EARB number</dt>
            <dd className="font-medium">{ob.licenceNumber || "—"}</dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-muted-foreground">Units</dt>
          <dd className="font-medium">{ob.unitCount || 0}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Rent paid to</dt>
          <dd className="font-medium">
            {PAYOUT[ob.payoutMethod] || "—"}
            {ob.payoutReference ? ` ${ob.payoutReference}` : ""}
          </dd>
        </div>
        <div className="sm:col-span-3">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" /> Counties
          </dt>
          <dd className="font-medium">{(ob.counties || []).join(", ") || "—"}</dd>
        </div>
        {ob.about && <p className="text-sm text-muted-foreground sm:col-span-3">{ob.about}</p>}
      </dl>
      <p className="text-xs text-muted-foreground">
        Submitted {formatDate(ob.submittedAt) || "—"}
        {ob.reviewedAt ? ` · Reviewed ${formatDate(ob.reviewedAt)}` : ""}
        {ob.reviewNote ? ` · “${ob.reviewNote}”` : ""}
      </p>
      {ob.status === "pending" && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (needed if sending back)" className="h-9" aria-label="Review note" />
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-9 gap-1" disabled={busy} onClick={() => decide("reject")}>
              <X className="h-3.5 w-3.5" /> Send back
            </Button>
            <Button size="sm" className="h-9 gap-1" disabled={busy} onClick={() => decide("approve")}>
              <Check className="h-3.5 w-3.5" /> Approve
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

const OnboardingApprovals = () => {
  const [status, setStatus] = useState("pending");
  const { data, setData, loading } = useManaged(`/admin/onboarding?status=${status}`);
  const list = data || [];
  const replace = (u) => setData((xs) => (status === "pending" ? xs.filter((x) => x._id !== u._id) : xs.map((x) => (x._id === u._id ? u : x))));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={ClipboardCheck}
        title="Landlord and agent approvals"
        description="Check details (and the EARB number for agents) before people can list homes or add tenants."
      />
      <Segmented
        ariaLabel="Filter applications"
        value={status}
        onChange={setStatus}
        options={[
          { value: "pending", label: "Waiting" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Sent back" },
          { value: "all", label: "All" },
        ]}
      />
      {loading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : list.length ? (
        <div className="space-y-3">
          {list.map((u) => (
            <Application key={u._id} u={u} onChanged={replace} />
          ))}
        </div>
      ) : (
        <EmptyState icon={BadgeCheck} title="Nothing waiting" body="New landlord and agent applications appear here." />
      )}
    </div>
  );
};

export default OnboardingApprovals;
