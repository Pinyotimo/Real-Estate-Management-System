import { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Hammer,
  Loader2,
  MapPin,
  MessageSquare,
  Send,
  ThumbsDown,
  ThumbsUp,
  User,
  Wrench,
} from "lucide-react";

import API from "@/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pill } from "@/components/oasis/primitives";
import { apiError, formatDate, formatKES, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const REPAIR_CATEGORIES = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  water: "Water / hot water",
  security: "Doors, locks & security",
  appliances: "Appliances",
  structural: "Walls, roof & floors",
  pests: "Pests",
  cleaning: "Cleaning & waste",
  general: "Something else",
};

// The stepper shows five stages; "acknowledged" counts as stage 2.
export const STAGES = [
  { key: "pending", label: "Submitted" },
  { key: "acknowledged", label: "Seen" },
  { key: "scheduled", label: "Scheduled" },
  { key: "in_progress", label: "Being fixed" },
  { key: "resolved", label: "Fixed" },
];
const ORDER = ["pending", "acknowledged", "scheduled", "in_progress", "resolved", "closed"];

export const STATUS_LABEL = {
  pending: "Submitted",
  acknowledged: "Seen by manager",
  scheduled: "Scheduled",
  in_progress: "Being fixed",
  resolved: "Fixed, awaiting your OK",
  closed: "Closed",
};

export const statusTone = (status) =>
  ({ pending: "warn", acknowledged: "default", scheduled: "default", in_progress: "default", resolved: "good", closed: "muted" })[status] ||
  "muted";

export const PriorityPill = ({ priority }) =>
  priority === "urgent" ? (
    <Pill tone="bad">Urgent</Pill>
  ) : priority === "low" ? (
    <Pill tone="muted">Low</Pill>
  ) : null;
PriorityPill.propTypes = { priority: PropTypes.string };

export const RepairProgress = ({ status }) => {
  const idx = ORDER.indexOf(status);
  const reached = (stage) => idx >= ORDER.indexOf(stage.key);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label={`Progress: ${STATUS_LABEL[status]}`}>
      {STAGES.map((stage, i) => {
        const done = reached(stage) || status === "closed";
        const current = !done ? false : i === STAGES.length - 1 || !reached(STAGES[i + 1]);
        return (
          <li key={stage.key} className="flex flex-col gap-1.5">
            <span
              className={cn(
                "h-1.5 rounded-full transition-colors",
                done ? (status === "closed" || stage.key === "resolved" ? "bg-emerald-500" : "bg-primary") : "bg-muted"
              )}
            />
            <span
              className={cn(
                "truncate text-[10px] font-medium sm:text-[11px]",
                current ? "text-foreground" : done ? "text-muted-foreground" : "text-muted-foreground/60"
              )}
            >
              {stage.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
};
RepairProgress.propTypes = { status: PropTypes.string.isRequired };

export const RepairTimeline = ({ updates = [] }) => (
  <ol className="relative space-y-3 border-l border-border pl-4">
    {[...updates].reverse().map((u) => (
      <li key={u._id || u.at} className="relative">
        <span
          className={cn(
            "absolute -left-[21px] top-1 flex h-2.5 w-2.5 rounded-full ring-4 ring-card",
            u.byRole === "tenant" ? "bg-muted-foreground" : "bg-primary"
          )}
        />
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
          <span className="font-semibold text-foreground">{u.byName || u.by?.name || "Oasis"}</span>
          <span className="capitalize text-muted-foreground">{u.byRole}</span>
          <span className="text-muted-foreground">· {timeAgo(u.at)}</span>
          {u.status && <span className="text-muted-foreground">· {STATUS_LABEL[u.status]}</span>}
        </div>
        {u.note && <p className="mt-0.5 text-sm text-foreground">{u.note}</p>}
      </li>
    ))}
  </ol>
);
RepairTimeline.propTypes = { updates: PropTypes.array };

/** One repair request, shown to the tenant or to the landlord/agent. */
export const RepairCard = ({ repair, viewer = "tenant", onChanged, managerPanel }) => {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const post = async (fn, success) => {
    setBusy(true);
    try {
      const { data } = await fn();
      toast.success(success);
      setNote("");
      onChanged?.(data.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const sendNote = () =>
    note.trim() && post(() => API.post(`/repairs/${repair._id}/comments`, { note }), "Message added.");
  const confirm = (fixed) =>
    post(
      () => API.put(`/repairs/${repair._id}/confirm`, { fixed, note: note || undefined }),
      fixed ? "Thanks, the repair is closed." : "We've told them it isn't fixed yet."
    );

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl p-0">
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-foreground">{repair.title}</h3>
              <PriorityPill priority={repair.priority} />
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Wrench className="h-3 w-3" /> {REPAIR_CATEGORIES[repair.category] || repair.category}
              </span>
              {repair.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {repair.location}
                </span>
              )}
              {viewer !== "tenant" && repair.property?.title && <span>· {repair.property.title}</span>}
              {viewer !== "tenant" && repair.tenant?.name && (
                <span className="inline-flex items-center gap-1">
                  · <User className="h-3 w-3" /> {repair.tenant.name}
                </span>
              )}
            </p>
          </div>
          <Pill tone={statusTone(repair.status)}>{STATUS_LABEL[repair.status]}</Pill>
        </div>

        <RepairProgress status={repair.status} />

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Reported {formatDate(repair.createdAt)}</span>
          {repair.scheduledFor && (
            <span className="inline-flex items-center gap-1 text-foreground">
              <CalendarClock className="h-3.5 w-3.5 text-primary" />
              Visit {formatDate(repair.scheduledFor, { weekday: "short", day: "numeric", month: "short" })}
            </span>
          )}
          {repair.assignedTo && (
            <span className="inline-flex items-center gap-1">
              <Hammer className="h-3.5 w-3.5" /> {repair.assignedTo}
            </span>
          )}
          {viewer !== "tenant" && repair.cost > 0 && <span>Cost {formatKES(repair.cost)}</span>}
          {repair.tenantRating && <span>Rated {repair.tenantRating}/5</span>}
        </div>

        {viewer === "tenant" && repair.status === "resolved" && (
          <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Marked as fixed. Is it working now?
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => confirm(false)}>
                <ThumbsDown className="h-3.5 w-3.5" /> Not yet
              </Button>
              <Button size="sm" className="gap-1.5" disabled={busy} onClick={() => confirm(true)}>
                <ThumbsUp className="h-3.5 w-3.5" /> Yes, it's fixed
              </Button>
            </div>
          </div>
        )}

        {managerPanel}
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between border-t border-border bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted"
      >
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" /> Details and updates ({repair.updates?.length || 0})
        </span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="space-y-4 border-t border-border p-4">
          <div className="space-y-1 text-sm">
            <p className="text-foreground">{repair.description}</p>
            {repair.accessNotes && (
              <p className="text-xs text-muted-foreground">Access: {repair.accessNotes}</p>
            )}
          </div>
          <RepairTimeline updates={repair.updates} />
          {repair.status !== "closed" && (
            <div className="flex items-end gap-2">
              <Textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={viewer === "tenant" ? "Add a message for your landlord or agent" : "Message the tenant"}
                aria-label="Message"
              />
              <Button size="icon-lg" onClick={sendNote} disabled={busy || !note.trim()} aria-label="Send message">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
RepairCard.propTypes = {
  repair: PropTypes.object.isRequired,
  viewer: PropTypes.oneOf(["tenant", "manager"]),
  onChanged: PropTypes.func,
  managerPanel: PropTypes.node,
};

export const StageIcon = ({ done }) =>
  done ? <Check className="h-3.5 w-3.5" /> : <CircleDot className="h-3.5 w-3.5" />;
StageIcon.propTypes = { done: PropTypes.bool };
