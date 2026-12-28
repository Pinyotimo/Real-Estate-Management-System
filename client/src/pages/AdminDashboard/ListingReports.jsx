import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Check, EyeOff, Flag, User, X } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, PageIntro, Pill, Segmented } from "@/components/oasis/primitives";
import { REPORT_REASONS } from "@/components/PropertyDetail/TrustPanel";
import { apiError, formatKES, timeAgo } from "@/lib/format";
import { useManaged } from "../manage/useManaged";

const SERIOUS = ["asked_payment_before_viewing", "fake_or_scam", "unsafe"];

const ReportCard = ({ r, onChanged }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const act = async (status, hideListing = false) => {
    setBusy(true);
    try {
      const { data } = await API.put(`/admin/reports/${r._id}`, { status, note, hideListing });
      toast.success(hideListing ? "Listing hidden and report closed." : "Report updated.");
      onChanged(data.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };
  const lister = r.property?.user;
  return (
    <Card className="gap-3 rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={SERIOUS.includes(r.reason) ? "bad" : "warn"}>{REPORT_REASONS[r.reason]}</Pill>
            {r.openReportsOnListing > 1 && <Pill tone="bad">{r.openReportsOnListing} open reports on this listing</Pill>}
            {r.property?.hidden && <Pill tone="muted">Listing hidden</Pill>}
          </div>
          <Link to={`/properties/${r.property?._id}`} className="mt-1 block font-semibold text-foreground hover:text-primary">
            {r.property?.title || "Listing removed"}
          </Link>
          <p className="text-xs text-muted-foreground">
            {[r.property?.estate, r.property?.county].filter(Boolean).join(", ")} · {formatKES(r.property?.price)} · reported {timeAgo(r.createdAt)}
          </p>
        </div>
        <Pill tone={r.status === "open" ? "warn" : "muted"}>{r.status}</Pill>
      </div>
      {r.details && <p className="rounded-xl bg-muted/50 p-3 text-sm text-foreground">“{r.details}”</p>}
      <div className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
        <p className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5" /> Lister: {lister?.name} ({lister?.role}, {lister?.onboarding?.status === "approved" ? "verified" : "not verified"}) · {lister?.phone}
        </p>
        <p>Reported by {r.reporter?.name} · {r.reporter?.phone}</p>
      </div>
      {r.status === "open" ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input className="h-9" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (shown to the lister if you hide the listing)" aria-label="Admin note" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="h-9 gap-1" disabled={busy} onClick={() => act("dismissed")}>
              <X className="h-3.5 w-3.5" /> Dismiss
            </Button>
            <Button size="sm" variant="secondary" className="h-9 gap-1" disabled={busy} onClick={() => act("resolved")}>
              <Check className="h-3.5 w-3.5" /> Resolved
            </Button>
            <Button size="sm" variant="destructive" className="h-9 gap-1" disabled={busy} onClick={() => act("resolved", true)}>
              <EyeOff className="h-3.5 w-3.5" /> Hide listing
            </Button>
          </div>
        </div>
      ) : (
        r.adminNote && <p className="text-xs text-muted-foreground">Admin note: {r.adminNote}</p>
      )}
    </Card>
  );
};

const ListingReports = () => {
  const [status, setStatus] = useState("open");
  const { data, setData, loading } = useManaged(`/admin/reports?status=${status}`);
  const list = data || [];
  const replace = (u) => setData((xs) => (status === "open" ? xs.filter((x) => x._id !== u._id) : xs.map((x) => (x._id === u._id ? { ...x, ...u } : x))));
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro icon={Flag} title="Listing reports" description="Reports from renters. Scam reports (asking for money before a viewing) come first." />
      <Segmented
        ariaLabel="Filter reports"
        value={status}
        onChange={setStatus}
        options={[
          { value: "open", label: "Open" },
          { value: "resolved", label: "Resolved" },
          { value: "dismissed", label: "Dismissed" },
          { value: "all", label: "All" },
        ]}
      />
      {loading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : list.length ? (
        <div className="space-y-3">
          {[...list]
            .sort((a, b) => SERIOUS.includes(b.reason) - SERIOUS.includes(a.reason))
            .map((r) => (
              <ReportCard key={r._id} r={r} onChanged={replace} />
            ))}
        </div>
      ) : (
        <EmptyState icon={Flag} title="No reports here" body="Reports from renters about listings appear here." />
      )}
    </div>
  );
};

export default ListingReports;
