import OasisLogo from "@/components/brand/OasisLogo";
import { useContext, useMemo } from "react";
import PropTypes from "prop-types";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { AuthContext } from "../../context/AuthContext";
import { useFavourites } from "../../context/FavouritesContext";
import {
  BarChart3,
  Bell,
  CalendarCheck,
  ChevronLeft,
  ClipboardCheck,
  Heart,
  Home,
  KeyRound,
  LogOut,
  Menu,
  PlusSquare,
  Search,
  Shield,
  UserPlus,
  LogIn,
  Wallet,
  Wrench,
  X,
  BadgeCheck,
} from "lucide-react";

const MANAGERS = ["landlord", "agent", "admin"];
const EVERYONE = ["guest", "tenant", "landlord", "agent", "admin"];

const navGroups = [
  {
    label: "Find a home",
    items: [
      { to: "/", label: "Browse homes", icon: Search, roles: EVERYONE },
      { to: "/favourites", label: "Saved homes", icon: Heart, roles: EVERYONE, hasBadge: true },
    ],
  },
  {
    label: "My home",
    items: [
      { to: "/tenant-dashboard", label: "My home", icon: KeyRound, roles: ["tenant"] },
      { to: "/tenant-dashboard?tab=rent", label: "Rent & deposit", icon: Wallet, roles: ["tenant"] },
      { to: "/tenant-dashboard?tab=repairs", label: "Repairs", icon: Wrench, roles: ["tenant"] },
      { to: "/tenant-dashboard?tab=viewings", label: "My viewings", icon: CalendarCheck, roles: ["tenant"] },
    ],
  },
  {
    label: "Manage",
    items: [
      { to: "/onboarding", label: "Finish onboarding", icon: BadgeCheck, roles: ["landlord", "agent"], needsOnboarding: true },
      { to: "/agent-dashboard", label: "Portfolio", icon: BarChart3, roles: MANAGERS },
      { to: "/manage/rent", label: "Rent & deposits", icon: Wallet, roles: MANAGERS },
      { to: "/manage/repairs", label: "Repairs", icon: Wrench, roles: MANAGERS },
      { to: "/manage/viewings", label: "Viewings", icon: CalendarCheck, roles: MANAGERS },
      { to: "/my-properties", label: "My listings", icon: Home, roles: MANAGERS },
      { to: "/add", label: "Add a listing", icon: PlusSquare, roles: MANAGERS },
    ],
  },
  {
    label: "Admin",
    items: [
      { to: "/admin", label: "Admin dashboard", icon: Shield, roles: ["admin"] },
      { to: "/admin/onboarding", label: "Approvals", icon: ClipboardCheck, roles: ["admin"] },
    ],
  },
  {
    label: "Activity",
    items: [{ to: "/notifications", label: "Notifications", icon: Bell, roles: ["tenant", "landlord", "agent", "admin"] }],
  },
  {
    label: "Account",
    items: [
      { to: "/login", label: "Sign in", icon: LogIn, roles: ["guest"] },
      { to: "/register", label: "Create account", icon: UserPlus, roles: ["guest"] },
    ],
  },
];

// Active state that also understands "?tab=" links into the tenant portal.
const isItemActive = (item, location) => {
  const [path, query] = item.to.split("?");
  if (path === "/") return location.pathname === "/";
  if (!location.pathname.startsWith(path)) return false;
  if (path === "/tenant-dashboard") {
    const tab = new URLSearchParams(location.search).get("tab") || "overview";
    const want = query ? new URLSearchParams(query).get("tab") : "overview";
    return tab === want;
  }
  if (path === "/admin") return location.pathname === "/admin";
  return true;
};

const Sidebar = ({
  isCollapsed = false,
  isMobileOpen = false,
  onMobileClose,
  onToggleCollapse,
}) => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const { count: favouritesCount } = useFavourites();
  const role = user?.role || "guest";

  const visibleGroups = useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) =>
              item.roles.includes(role) && (!item.needsOnboarding || user?.canPublish === false)
          ),
        }))
        .filter((group) => group.items.length > 0),
    [role, user?.canPublish]
  );

  const handleLogout = () => {
    if (logout) logout();
    if (onMobileClose) onMobileClose();
  };

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isMobileOpen && (
        <button
          type="button"
          tabIndex={-1}
          className="fixed inset-0 z-40 cursor-pointer border-none bg-black/60 backdrop-blur-sm outline-none transition-opacity lg:hidden"
          aria-label="Close navigation"
          onClick={onMobileClose}
        />
      )}

      {/* Main Sidebar Drawer */}
      <aside
        aria-label="Primary navigation"
        className={`fixed bottom-0 left-0 top-0 z-40 flex flex-col border-r border-border bg-card transition-all duration-300 ease-in-out ${
          isMobileOpen
            ? "translate-x-0 w-64 shadow-float"
            : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* Header Section: Brand & Controls */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link
            to="/landing"
            className="group flex min-w-0 items-center gap-3 focus:outline-none"
            onClick={onMobileClose}
            title="Marketing site"
          >
            <OasisLogo size="sm" showText={!isCollapsed} />
          </Link>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface-soft hover:text-text-primary lg:flex"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <Menu className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onMobileClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface-soft hover:text-text-primary lg:hidden"
            aria-label="Close menu"
            title="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Group Items */}
        <nav className="custom-scrollbar flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {visibleGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCollapsed && (
                <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </div>
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isFavouritesItem = item.hasBadge;
                  const isActive = isItemActive(item, location);

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      aria-current={isActive ? "page" : undefined}
                      onClick={onMobileClose}
                      title={isCollapsed ? item.label : undefined}
                      className={() =>
                        `relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all duration-150 ${
                          isActive
                            ? "border-transparent text-brand-blue"
                            : "border-transparent text-text-secondary hover:translate-x-0.5 hover:bg-surface-soft hover:text-foreground"
                        } ${isCollapsed ? "lg:justify-center lg:px-0" : ""}`
                      }
                    >
                      {() => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="sidebar-active-indicator"
                              aria-hidden="true"
                              className="absolute inset-0 rounded-xl border border-brand-blue/20 bg-brand-very-light-blue shadow-xs"
                              transition={{ type: "spring", stiffness: 380, damping: 32 }}
                            />
                          )}
                          <div className="relative z-10 flex items-center justify-center">
                            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                            {/* Collapsed view badge indicator */}
                            {isCollapsed && isFavouritesItem && favouritesCount > 0 && (
                              <span className="absolute -right-1.5 -top-1 flex h-2.5 w-2.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                              </span>
                            )}
                          </div>

                          {!isCollapsed && (
                            <div className="relative z-10 flex min-w-0 flex-1 items-center justify-between">
                              <span className="truncate">{item.label}</span>
                              {/* Expanded view numeric count badge */}
                              {isFavouritesItem && favouritesCount > 0 && (
                                <span className="ml-auto inline-flex items-center justify-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold leading-none text-rose-600 dark:border-rose-900/40 dark:bg-rose-950/80 dark:text-rose-400">
                                  {favouritesCount}
                                </span>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer: User Logout */}
        {user && (
          <div className="shrink-0 border-t border-border p-3">
            <button
              type="button"
              onClick={handleLogout}
              title={isCollapsed ? "Sign Out" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl border border-rose-200/70 bg-rose-50/50 px-3 py-2.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-900/50 ${
                isCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              {!isCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

Sidebar.propTypes = {
  isCollapsed: PropTypes.bool,
  isMobileOpen: PropTypes.bool,
  onMobileClose: PropTypes.func,
  onToggleCollapse: PropTypes.func,
};

export default Sidebar;
