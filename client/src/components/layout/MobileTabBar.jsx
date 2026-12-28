import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { motion } from "framer-motion";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import OasisLogo from "@/components/brand/OasisLogo";
import { useAuth } from "@/context/AuthContext";
import { useFavourites } from "@/context/FavouritesContext";
import { ROLE_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { accountLinks, isNavActive, navFor } from "./navConfig";

// Bottom tab bar on phones and tablets: four role-specific tabs and "More".
const MobileTabBar = () => {
  const { user, logout } = useAuth();
  const { count } = useFavourites();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const nav = navFor(user);

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {nav.tabs.map((item) => {
            const active = isNavActive(item, location);
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="tab-active"
                      className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative">
                    <item.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
                    {item.badge === "saved" && count > 0 && (
                      <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                        {count}
                      </span>
                    )}
                  </span>
                  {item.short}
                </NavLink>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground"
              aria-label="More"
            >
              <Menu className="h-5 w-5" />
              More
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetHeader className="pb-2">
            <SheetTitle className="flex items-center gap-2">
              <OasisLogo size="sm" showText={false} />
              {user ? user.name : "Oasis"}
            </SheetTitle>
            {user && <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]} · {user.email}</p>}
          </SheetHeader>
          <ul className="grid grid-cols-3 gap-2 overflow-y-auto px-5 sm:grid-cols-4">
            {nav.more.map((item) => {
              const active = isNavActive(item, location);
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-medium transition-colors",
                      active ? "border-primary/40 bg-primary/10 text-primary" : "border-border hover:bg-muted"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
          <div className="mx-5 flex flex-wrap gap-2 border-t border-border pt-3">
            {accountLinks(user).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            ))}
          </div>
          {user && (
            <div className="px-5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 py-2.5 text-sm font-medium text-destructive"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
};

export default MobileTabBar;
