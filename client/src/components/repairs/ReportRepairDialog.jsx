import { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError } from "@/lib/format";
import { cn } from "@/lib/utils";
import { REPAIR_CATEGORIES } from "./repairUi";

const PRIORITIES = [
  { value: "low", label: "Can wait", hint: "Within 2 weeks" },
  { value: "normal", label: "Soon", hint: "This week" },
  { value: "urgent", label: "Urgent", hint: "No water, power, or unsafe" },
];

const EMPTY = { title: "", category: "plumbing", location: "", priority: "normal", description: "", accessNotes: "" };

const ReportRepairDialog = ({ open, onOpenChange, leases, onCreated }) => {
  const [form, setForm] = useState({ ...EMPTY, propertyId: leases[0]?.property?._id || "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await API.post("/repairs", { ...form, propertyId: form.propertyId || leases[0]?.property?._id });
      toast.success("Repair reported. Your landlord or agent has been notified.");
      setForm({ ...EMPTY, propertyId: form.propertyId });
      onOpenChange(false);
      onCreated?.(data.data);
    } catch (err) {
      toast.error(apiError(err, "We couldn't send the report."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Report a repair</DialogTitle>
            <DialogDescription>Tell us what's wrong. You can follow progress here.</DialogDescription>
          </DialogHeader>

          {leases.length > 1 && (
            <div className="grid gap-1.5">
              <Label htmlFor="r-home">Home</Label>
              <NativeSelect id="r-home" value={form.propertyId} onChange={set("propertyId")}>
                {leases.map((l) => (
                  <option key={l._id} value={l.property?._id}>
                    {l.property?.title}
                    {l.unitLabel ? ` · ${l.unitLabel}` : ""}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="r-title">What's the problem?</Label>
            <Input id="r-title" required maxLength={120} value={form.title} onChange={set("title")} placeholder="E.g. Kitchen sink leaking" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="r-cat">Type</Label>
              <NativeSelect id="r-cat" value={form.category} onChange={set("category")}>
                {Object.entries(REPAIR_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="r-loc">Where in the home</Label>
              <Input id="r-loc" value={form.location} onChange={set("location")} placeholder="E.g. Bathroom" />
            </div>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">How urgent?</legend>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => (
                <label
                  key={p.value}
                  className={cn(
                    "flex cursor-pointer flex-col rounded-xl border p-2.5 text-xs transition-colors",
                    form.priority === p.value
                      ? p.value === "urgent"
                        ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  )}
                >
                  <input
                    type="radio"
                    name="priority"
                    className="sr-only"
                    value={p.value}
                    checked={form.priority === p.value}
                    onChange={set("priority")}
                  />
                  <span className="font-semibold">{p.label}</span>
                  <span className="text-[10px] text-muted-foreground">{p.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-1.5">
            <Label htmlFor="r-desc">Describe it</Label>
            <Textarea
              id="r-desc"
              required
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={set("description")}
              placeholder="When did it start? What have you noticed?"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="r-access">When can a fundi come in? (optional)</Label>
            <Input id="r-access" value={form.accessNotes} onChange={set("accessNotes")} placeholder="E.g. Weekdays after 5pm, call first" />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !leases.length} className="gap-2">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

ReportRepairDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  leases: PropTypes.array.isRequired,
  onCreated: PropTypes.func,
};

export default ReportRepairDialog;
