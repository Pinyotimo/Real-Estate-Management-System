import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { CalendarCheck, CalendarDays, Heart, Loader2, Smartphone, Sun, Sunrise, Sunset } from "lucide-react";

import API from "@/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useFavourites } from "@/context/FavouritesContext";
import { apiError, formatKES } from "@/lib/format";
import { isForSale, isOpenForViewing, moveInCost, statusOf } from "@/components/property/status";
import { cn } from "@/lib/utils";

const SLOTS = [
  { value: "morning", label: "Morning", hint: "8am–12pm", Icon: Sunrise },
  { value: "afternoon", label: "Afternoon", hint: "12pm–4pm", Icon: Sun },
  { value: "evening", label: "Evening", hint: "4pm–6:30pm", Icon: Sunset },
];

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const BookViewingCard = ({ property }) => {
  const { user } = useAuth();
  const location = useLocation();
  const { isFavourite, toggleFavourite } = useFavourites();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ preferredDate: tomorrow(), timeSlot: "morning", phone: "", message: "" });

  // Already asked to view this home? Show that instead of a second request.
  useEffect(() => {
    if (!user) return;
    let live = true;
    API.get("/viewings/mine")
      .then(({ data }) => {
        const open = (data.data || []).some(
          (v) => v.property?._id === property._id && ["requested", "confirmed", "rescheduled"].includes(v.status)
        );
        if (live && open) setDone(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user, property._id]);

  const sale = isForSale(property);
  const rent = Number(property.price) || 0;
  const deposit = rent * (property.depositMonths ?? 1);
  const service = Number(property.serviceCharge) || 0;
  const status = statusOf(property);
  const canView = isOpenForViewing(property);
  const saved = isFavourite(property._id);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await API.post("/viewings", {
        propertyId: property._id,
        preferredDate: form.preferredDate,
        timeSlot: form.timeSlot,
        phone: form.phone || user?.phone,
        message: form.message,
      });
      setDone(true);
      setOpen(false);
      toast.success("Viewing requested. You'll get a notification when it's confirmed.");
    } catch (err) {
      toast.error(apiError(err, "We couldn't send the request."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="gap-0 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-2xl font-bold tracking-tight text-foreground">{formatKES(rent)}</p>
          <p className="text-xs text-muted-foreground">{sale ? "Asking price" : "per month"}</p>
        </div>
        <span className={cn("card-chip", status.text)}>
          <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
          {status.label}
        </span>
      </div>

      {!sale && (
        <>
          <Separator className="my-4" />
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">First month</dt>
              <dd className="font-medium">{formatKES(rent)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                Deposit ({property.depositMonths ?? 1} {property.depositMonths === 1 ? "month" : "months"})
              </dt>
              <dd className="font-medium">{formatKES(deposit)}</dd>
            </div>
            {service > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Service charge</dt>
                <dd className="font-medium">{formatKES(service)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-border pt-2">
              <dt className="font-semibold text-foreground">To move in</dt>
              <dd className="font-bold text-foreground">{formatKES(moveInCost(property))}</dd>
            </div>
          </dl>
        </>
      )}

      <div className="mt-5 grid gap-2">
        {done ? (
          <Button asChild variant="secondary" className="h-10 gap-2">
            <Link to="/tenant-dashboard?tab=viewings">
              <CalendarCheck className="h-4 w-4" /> Viewing requested
            </Link>
          </Button>
        ) : user ? (
          <Button className="h-10 gap-2" disabled={!canView} onClick={() => setOpen(true)}>
            <CalendarDays className="h-4 w-4" />
            {canView ? "Request a viewing" : "Not open for viewings"}
          </Button>
        ) : (
          <Button asChild className="h-10 gap-2">
            <Link to="/login" state={{ from: location }}>
              <CalendarDays className="h-4 w-4" /> Sign in to book a viewing
            </Link>
          </Button>
        )}
        <Button
          variant="outline"
          className="h-10 gap-2"
          onClick={() => toggleFavourite(property)}
          aria-pressed={saved}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-rose-500 text-rose-500")} />
          {saved ? "Saved" : "Save home"}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Request a viewing</DialogTitle>
              <DialogDescription>{property.title}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor="v-date">Preferred day</Label>
              <Input
                id="v-date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.preferredDate}
                onChange={(e) => setForm((f) => ({ ...f, preferredDate: e.target.value }))}
                required
              />
            </div>
            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">Time of day</legend>
              <div className="grid grid-cols-3 gap-2">
                {SLOTS.map(({ value, label, hint, Icon }) => (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border p-2.5 text-center text-xs transition-colors",
                      form.timeSlot === value ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                    )}
                  >
                    <input
                      type="radio"
                      name="slot"
                      value={value}
                      className="sr-only"
                      checked={form.timeSlot === value}
                      onChange={() => setForm((f) => ({ ...f, timeSlot: value }))}
                    />
                    <Icon className="h-4 w-4" />
                    <span className="font-semibold">{label}</span>
                    <span className="text-[10px] text-muted-foreground">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-1.5">
              <Label htmlFor="v-phone">Phone for the agent to call</Label>
              <div className="relative">
                <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="v-phone"
                  className="pl-9"
                  placeholder={user?.phone || "+254 7XX XXX XXX"}
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="v-msg">Anything they should know? (optional)</Label>
              <Textarea
                id="v-msg"
                rows={3}
                maxLength={600}
                placeholder="E.g. moving in February with two children"
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy} className="gap-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

BookViewingCard.propTypes = { property: PropTypes.object.isRequired };

export default BookViewingCard;
