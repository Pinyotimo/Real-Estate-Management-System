import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CalendarClock, Download, Hammer, Loader2, Wrench } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { EmptyState, PageIntro, Segmented, Stat } from "@/components/oasis/primitives";
import { RepairCard, STATUS_LABEL } from "@/components/repairs/repairUi";
import { apiError } from "@/lib/format";
import { CHART, CountBars } from "@/components/charts/OasisCharts";
import { downloadCSV } from "@/lib/exporters";
import { useManaged } from "./useManaged";

const NEXT = {
  pending: ["acknowledged", "scheduled", "in_progress", "resolved"],
  acknowledged: ["scheduled", "in_progress", "resolved"],
  scheduled: ["in_progress", "resolved", "acknowledged"],
  in_progress: ["resolved", "scheduled"],
  resolved: ["in_progress", "closed"],
  closed: [],
};

const ACTION_LABEL = {
  acknowledged: "Mark as seen",
  scheduled: "Schedule a visit",
  in_progress: "Work has started",
  resolved: "Mark as fixed",
  closed: "Close without tenant OK",
};

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

const UpdatePanel = ({ repair, onSaved }) => {
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [assignedTo, setAssignedTo] = useState(repair.assignedTo || "");
  const [scheduledFor, setScheduledFor] = useState(toInputDate(repair.scheduledFor));
  const [cost, setCost] = useState(repair.cost || "");
  const [busy, setBusy] = useState(false);
  const options = NEXT[repair.status] || [];
  if (repair.status === "closed") return null;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await API.put(`/repairs/${repair._id}`, {
        status: status || undefined,
        note: note || undefined,
        assignedTo,
        scheduledFor: scheduledFor || null,
        cost: cost === "" ? undefined : Number(cost),
      });
      toast.success("Update saved. The tenant has been notified.");
      setStatus("");
      setNote("");
      onSaved(data.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-2.5 rounded-xl border border-border bg-muted/30 p-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <NativeSelect aria-label="Next step" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Keep as “{STATUS_LABEL[repair.status]}”</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {ACTION_LABEL[o]}
            </option>
          ))}
        </NativeSelect>
        <div className="relative">
          <Hammer className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-10 pl-9" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="Fundi or contractor" aria-label="Assigned to" />
        </div>
        <div className="relative">
          <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-10 pl-9" type="date" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} aria-label="Visit date" />
        </div>
        <Input className="h-10" type="number" min="0" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Cost (KES), private" aria-label="Cost in KES" />
      </div>
      <div className="flex gap-2">
        <Input className="h-10" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the tenant (optional)" aria-label="Note for the tenant" />
        <Button type="submit" disabled={busy} className="h-10 gap-2">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </Button>
      </div>
    </form>
  );
};

const ManageRepairs = () => {
  const { data, setData, loading, error } = useManaged("/repairs/manage");
  const [view, setView] = useState("open");
  const repairs = data || [];
  const counts = {
    open: repairs.filter((r) => !["resolved", "closed"].includes(r.status)).length,
    urgent: repairs.filter((r) => r.priority === "urgent" && !["resolved", "closed"].includes(r.status)).length,
    waiting: repairs.filter((r) => r.status === "resolved").length,
    closed: repairs.filter((r) => r.status === "closed").length,
  };
  const shown = repairs.filter((r) => {
    if (view === "open") return !["resolved", "closed"].includes(r.status);
    if (view === "urgent") return r.priority === "urgent" && !["resolved", "closed"].includes(r.status);
    if (view === "waiting") return r.status === "resolved";
    if (view === "closed") return r.status === "closed";
    return true;
  });
  const byStatus = [
    { name: "New", value: repairs.filter((r) => r.status === "pending").length, fill: CHART.warn },
    { name: "Seen", value: repairs.filter((r) => r.status === "acknowledged").length, fill: CHART.primary },
    { name: "Booked", value: repairs.filter((r) => r.status === "scheduled").length, fill: CHART.primary },
    { name: "Fixing", value: repairs.filter((r) => r.status === "in_progress").length, fill: CHART.primary },
    { name: "Fixed", value: repairs.filter((r) => r.status === "resolved").length, fill: CHART.good },
    { name: "Closed", value: repairs.filter((r) => r.status === "closed").length, fill: CHART.muted },
  ];
  const byPriority = ["urgent", "high", "medium", "low"].map((p) => ({
    name: p[0].toUpperCase() + p.slice(1),
    value: repairs.filter((r) => r.priority === p && !["resolved", "closed"].includes(r.status)).length,
    fill: p === "urgent" ? CHART.bad : p === "high" ? CHART.warn : CHART.primary,
  }));
  const exportCsv = () =>
    downloadCSV(
      `oasis-repairs-${new Date().toISOString().slice(0, 10)}`,
      [
        { label: "Reported", value: (r) => String(r.createdAt).slice(0, 10) },
        { label: "Title", value: (r) => r.title },
        { label: "Category", value: (r) => r.category },
        { label: "Priority", value: (r) => r.priority },
        { label: "Status", value: (r) => STATUS_LABEL[r.status] || r.status },
        { label: "Property", value: (r) => r.property?.title },
        { label: "Tenant", value: (r) => r.tenant?.name },
        { label: "Scheduled for", value: (r) => (r.scheduledFor ? String(r.scheduledFor).slice(0, 10) : "") },
        { label: "Cost (KES)", value: (r) => r.cost ?? "" },
      ],
      shown
    );
  const replace = (u) => setData((list) => list.map((r) => (r._id === u._id ? u : r)));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={Wrench}
        title="Repairs"
        description="Every request from your tenants, with its progress. Updates notify the tenant."
        actions={
          repairs.length > 0 && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          )
        }
      />
      {error && (
        <Card className="flex-row items-center gap-2 rounded-2xl border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" /> {error}
        </Card>
      )}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Open" value={counts.open} icon={Wrench} />
            <Stat label="Urgent" value={counts.urgent} icon={AlertTriangle} tone={counts.urgent ? "bad" : "good"} />
            <Stat label="Waiting for tenant OK" value={counts.waiting} tone="good" />
            <Stat label="Closed" value={counts.closed} tone="muted" />
          </div>
          {repairs.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              <CountBars title="Repairs by stage" subtitle="All requests" data={byStatus} />
              <CountBars title="Open repairs by priority" subtitle="Not yet fixed" data={byPriority} />
            </div>
          )}
          <Segmented
            ariaLabel="Filter repairs"
            value={view}
            onChange={setView}
            options={[
              { value: "open", label: "Open", count: counts.open },
              { value: "urgent", label: "Urgent", count: counts.urgent },
              { value: "waiting", label: "Fixed, awaiting OK", count: counts.waiting },
              { value: "closed", label: "Closed" },
              { value: "all", label: "All" },
            ]}
          />
          {shown.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {shown.map((r) => (
                <RepairCard
                  key={r._id}
                  repair={r}
                  viewer="manager"
                  onChanged={replace}
                  managerPanel={<UpdatePanel repair={r} onSaved={replace} />}
                />
              ))}
            </div>
          ) : (
            <EmptyState icon={Wrench} title="Nothing here" body="New repair requests from tenants appear here." />
          )}
        </>
      )}
    </div>
  );
};

export default ManageRepairs;
