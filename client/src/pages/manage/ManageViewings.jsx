import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, CalendarCheck, CalendarClock, CalendarPlus, Check, MessageSquare, Phone, X } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, PageIntro, Pill, Segmented } from "@/components/oasis/primitives";
import { apiError, formatDate } from "@/lib/format";
import { useManaged } from "./useManaged";
import { downloadViewingICS } from "@/lib/exporters";

const STATUS = {
  requested: { label: "New request", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "good" },
  rescheduled: { label: "New time offered", tone: "default" },
  declined: { label: "Declined", tone: "bad" },
  completed: { label: "Done", tone: "muted" },
  cancelled: { label: "Cancelled by viewer", tone: "muted" },
};
const SLOT = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

const ViewingRow = ({ v, onChanged }) => {
  const [note, setNote] = useState(v.managerNote || "");
  const [date, setDate] = useState(new Date(v.confirmedFor || v.preferredDate).toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const act = async (status) => {
    setBusy(true);
    try {
      const { data } = await API.put(`/viewings/${v._id}`, { status, managerNote: note, confirmedFor: status === "declined" ? undefined : date });
      toast.success("Saved. The viewer has been notified.");
      onChanged(data.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };
  const open = ["requested", "rescheduled", "confirmed"].includes(v.status);
  const changedDate = date !== new Date(v.preferredDate).toISOString().slice(0, 10);

  return (
    <Card className="gap-3 rounded-2xl p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-foreground">{v.name}</p>
            <Pill tone={STATUS[v.status].tone}>{STATUS[v.status].label}</Pill>
          </div>
          <p className="text-xs text-muted-foreground">
            <Link to={`/properties/${v.property?._id}`} className="hover:text-primary">
              {v.property?.title}
            </Link>{" "}
            · asked for {formatDate(v.preferredDate, { weekday: "short", day: "numeric", month: "short" })}, {SLOT[v.timeSlot]}
          </p>
          {v.message && (
            <p className="mt-1 flex items-start gap-1.5 text-sm text-foreground">
              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" /> {v.message}
            </p>
          )}
        </div>
        <Button asChild size="sm" variant="outline" className="gap-1.5 self-start">
          <a href={`tel:${v.phone}`}>
            <Phone className="h-3.5 w-3.5" /> {v.phone}
          </a>
        </Button>
      </div>
      {open && (
        <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto]">
          <div className="relative">
            <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="date" className="h-9 pl-9" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Viewing date" />
          </div>
          <Input className="h-9" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Where to meet, who to ask for" aria-label="Note for the viewer" />
          <div className="flex gap-2">
            {v.status === "confirmed" ? (
              <>
                <Button size="sm" className="h-9 gap-1" disabled={busy} onClick={() => act("completed")}>
                  <Check className="h-3.5 w-3.5" /> Mark viewed
                </Button>
                <Button size="sm" variant="outline" className="h-9 gap-1" onClick={() => downloadViewingICS(v)} aria-label="Add to calendar">
                  <CalendarPlus className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <Button size="sm" className="h-9 gap-1" disabled={busy} onClick={() => act(changedDate ? "rescheduled" : "confirmed")}>
                <Check className="h-3.5 w-3.5" /> {changedDate ? "Offer this date" : "Confirm"}
              </Button>
            )}
            <Button size="sm" variant="outline" className="h-9 gap-1" disabled={busy} onClick={() => act("declined")}>
              <X className="h-3.5 w-3.5" /> Decline
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

const ManageViewings = () => {
  const { data, setData, loading, error } = useManaged("/viewings/manage");
  const [view, setView] = useState("upcoming");
  const all = data || [];
  const upcoming = all.filter((v) => ["requested", "rescheduled", "confirmed"].includes(v.status));
  const shown = view === "upcoming" ? upcoming : all.filter((v) => !upcoming.includes(v));
  const replace = (u) => setData((list) => list.map((x) => (x._id === u._id ? u : x)));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro icon={CalendarCheck} title="Viewings" description="Requests from house hunters for the homes you manage." />
      {error && (
        <Card className="flex-row items-center gap-2 rounded-2xl border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" /> {error}
        </Card>
      )}
      <Segmented
        ariaLabel="Filter viewings"
        value={view}
        onChange={setView}
        options={[
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "past", label: "Past" },
        ]}
      />
      {loading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : shown.length ? (
        <div className="space-y-3">
          {shown.map((v) => (
            <ViewingRow key={v._id} v={v} onChanged={replace} />
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarCheck} title="No viewings" body="When someone requests a viewing of your listings, it appears here." />
      )}
    </div>
  );
};

export default ManageViewings;
