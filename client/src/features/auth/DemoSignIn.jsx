import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "sonner";
import { Building2, FlaskConical, Hourglass, KeyRound, Loader2, Search, ShieldCheck, UserCog } from "lucide-react";

import API from "@/api";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const ROLES = {
  tenant: { label: "Tenant", hint: "Renting, owes a balance", icon: KeyRound },
  hunter: { label: "House hunter", hint: "Viewings and saved homes", icon: Search },
  landlord: { label: "Landlord", hint: "Approved, has tenants", icon: Building2 },
  agent: { label: "Agent", hint: "Manages for landlords", icon: UserCog },
  pending_landlord: { label: "New landlord", hint: "Waiting for approval", icon: Hourglass },
  admin: { label: "Admin", hint: "Approvals and reports", icon: ShieldCheck },
};

/** One-tap sign-in to seeded test accounts. Hidden unless the server has DEMO_MODE=true. */
const DemoSignIn = ({ onBeforeRedirect, className }) => {
  const { demoLogin } = useAuth();
  const [roles, setRoles] = useState([]);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    let alive = true;
    API.get("/auth/demo")
      .then(({ data }) => alive && data?.data?.enabled && setRoles(data.data.roles || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!roles.length) return null;

  const go = async (role) => {
    setBusy(role);
    onBeforeRedirect?.();
    const r = await demoLogin(role);
    if (!r.success) toast.error(r.error);
    setBusy("");
  };

  return (
    <div className={cn("rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/5 p-3", className)}>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <FlaskConical className="h-3.5 w-3.5" /> Try a demo account (test data only)
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {roles
          .filter((r) => ROLES[r])
          .map((r) => {
            const { label, hint, icon: Icon } = ROLES[r];
            return (
              <button
                key={r}
                type="button"
                disabled={Boolean(busy)}
                onClick={() => go(r)}
                className="flex items-start gap-2 rounded-xl border border-border bg-card p-2.5 text-left transition hover:border-primary/40 hover:bg-primary/5 disabled:opacity-60"
              >
                {busy === r ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" /> : <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-foreground">{label}</span>
                  <span className="block text-[11px] leading-tight text-muted-foreground">{hint}</span>
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
};

DemoSignIn.propTypes = { onBeforeRedirect: PropTypes.func, className: PropTypes.string };

export default DemoSignIn;
