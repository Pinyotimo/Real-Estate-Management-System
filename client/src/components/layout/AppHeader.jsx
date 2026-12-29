import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, MoreHorizontal, Search, Settings, User } from "lucide-react";

import OasisLogo from "@/components/brand/OasisLogo";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/Notifications/NotificationBell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { useFavourites } from "@/context/FavouritesContext";
import { ROLE_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { homeFor, isNavActive, navFor } from "./navConfig";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "G";

const AppHeader = () => {
  const { user, logout } = useAuth();
  const { count } = useFavourites();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const nav = navFor(user);
  const overflow = nav.more.filter((m) => !nav.primary.some((p) => p.to === m.to));

  const search = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/?keyword=${encodeURIComponent(q)}` : "/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to={homeFor(user)} className="shrink-0" aria-label="Oasis home">
          <OasisLogo size="sm" subtitle="" />
        </Link>

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {nav.primary.map((item) => {
            const active = isNavActive(item, location);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.badge === "saved" && count > 0 && (
                  <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{count}</span>
                )}
              </NavLink>
            );
          })}
          {overflow.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1 rounded-full text-muted-foreground">
                  <MoreHorizontal className="h-4 w-4" /> More
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {overflow.map((item) => (
                  <DropdownMenuItem key={item.to} onSelect={() => navigate(item.to)} className="gap-2">
                    <item.icon className="h-4 w-4" /> {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {/* The home page has its own search, so the header one shows elsewhere only. */}
          {location.pathname !== "/" && (
          <form role="search" onSubmit={search} className="relative hidden xl:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search an area…"
              aria-label="Search homes by area"
              className="h-9 w-52 rounded-full border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition-colors focus:border-primary focus:bg-background"
            />
          </form>
          )}
          <ThemeToggle />
          {user && <NotificationBell />}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-transparent p-0.5 pr-1 transition-colors hover:border-border hover:bg-muted sm:pr-2"
                  aria-label="Account menu"
                >
                  {user.profilePicture ? (
                    <img src={user.profilePicture} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {initials(user.name)}
                    </span>
                  )}
                  <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
                    {ROLE_LABELS[user.role]}
                    {user.canPublish && ["landlord", "agent"].includes(user.role) ? " · Verified" : ""}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate("/profile")} className="gap-2">
                  <User className="h-4 w-4" /> My profile
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate("/settings")} className="gap-2">
                  <Settings className="h-4 w-4" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={logout} className="gap-2 text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link to="/login" state={{ from: location }}>
                  Sign in
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register">Get started</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
