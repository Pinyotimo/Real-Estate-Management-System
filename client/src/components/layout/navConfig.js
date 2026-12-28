import {
  BadgeCheck,
  BarChart3,
  Bell,
  ChartNoAxesCombined,
  CalendarCheck,
  ClipboardCheck,
  Flag,
  Heart,
  Home,
  KeyRound,
  LayoutGrid,
  ListChecks,
  LogIn,
  Map,
  PlusSquare,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
  Wallet,
  Wrench,
} from "lucide-react";

// One place that decides what each role sees in the top bar (primary),
// the phone tab bar (tabs, max 4 + "More") and the "More" menu (everything).

const I = {
  browse: { to: "/", label: "Find a home", short: "Search", icon: Search },
  map: { to: "/?view=map", label: "Map", short: "Map", icon: Map },
  saved: { to: "/favourites", label: "Saved", short: "Saved", icon: Heart, badge: "saved" },
  myHome: { to: "/tenant-dashboard", label: "My home", short: "Home", icon: KeyRound },
  steps: { to: "/tenant-dashboard?tab=start", label: "Getting started", short: "Steps", icon: ListChecks },
  rentT: { to: "/tenant-dashboard?tab=rent", label: "Rent", short: "Rent", icon: Wallet },
  repairsT: { to: "/tenant-dashboard?tab=repairs", label: "Repairs", short: "Repairs", icon: Wrench },
  viewingsT: { to: "/tenant-dashboard?tab=viewings", label: "Viewings", short: "Viewings", icon: CalendarCheck },
  portfolio: { to: "/agent-dashboard", label: "Dashboard", short: "Dashboard", icon: BarChart3 },
  analytics: { to: "/analytics", label: "Analytics", short: "Analytics", icon: ChartNoAxesCombined },
  rentM: { to: "/manage/rent", label: "Rent & deposits", short: "Rent", icon: Wallet },
  repairsM: { to: "/manage/repairs", label: "Repairs", short: "Repairs", icon: Wrench },
  viewingsM: { to: "/manage/viewings", label: "Viewings", short: "Viewings", icon: CalendarCheck },
  listings: { to: "/my-properties", label: "My listings", short: "Listings", icon: Home },
  addListing: { to: "/add", label: "Add a listing", short: "Add", icon: PlusSquare },
  onboarding: { to: "/onboarding", label: "Finish onboarding", short: "Onboard", icon: BadgeCheck },
  admin: { to: "/admin", label: "Admin", short: "Admin", icon: Shield },
  approvals: { to: "/admin/onboarding", label: "Approvals", short: "Approvals", icon: ClipboardCheck },
  reports: { to: "/admin/reports", label: "Listing reports", short: "Reports", icon: Flag },
  notifications: { to: "/notifications", label: "Notifications", short: "Alerts", icon: Bell },
  signIn: { to: "/login", label: "Sign in", short: "Sign in", icon: LogIn },
  register: { to: "/register", label: "Create account", short: "Join", icon: UserPlus },
  all: { to: "/", label: "All homes", short: "Homes", icon: LayoutGrid },
  profile: { to: "/profile", label: "My profile", short: "Profile", icon: User },
  settings: { to: "/settings", label: "Settings", short: "Settings", icon: Settings },
  safety: { to: "/safety", label: "Safety tips", short: "Safety", icon: ShieldCheck },
};

// Where the logo takes each role: their own starting page.
export const homeFor = (user) => {
  if (!user) return "/landing";
  if (user.role === "tenant") return "/tenant-dashboard";
  if (user.role === "admin") return "/admin";
  if (["landlord", "agent"].includes(user.role)) return user.canPublish === false ? "/onboarding" : "/agent-dashboard";
  return "/";
};

// Account and help links shown under the main links in the phone "More" sheet.
export const accountLinks = (user) => (user ? [I.profile, I.settings, I.safety] : [I.safety]);

export const navFor = (user) => {
  const role = user?.role || "guest";
  const pendingOnboarding = ["landlord", "agent"].includes(role) && user?.canPublish === false;

  if (role === "guest") {
    return {
      primary: [I.browse, I.map, I.saved],
      tabs: [I.browse, I.map, I.saved, I.signIn],
      more: [I.browse, I.map, I.saved, I.signIn, I.register],
    };
  }
  if (role === "tenant") {
    return {
      primary: [I.myHome, I.rentT, I.repairsT, I.browse, I.saved],
      tabs: [I.myHome, I.browse, I.rentT, I.repairsT],
      more: [I.myHome, I.steps, I.rentT, I.repairsT, I.viewingsT, I.browse, I.map, I.saved, I.notifications],
    };
  }
  const manager = pendingOnboarding
    ? [I.onboarding, I.browse, I.saved]
    : [I.portfolio, I.analytics, I.rentM, I.repairsM, I.listings];
  const managerMore = pendingOnboarding
    ? [I.onboarding, I.browse, I.map, I.saved, I.notifications]
    : [I.portfolio, I.analytics, I.rentM, I.repairsM, I.viewingsM, I.listings, I.addListing, I.browse, I.map, I.saved, I.notifications];
  if (role === "admin") {
    return {
      primary: [I.admin, I.analytics, I.approvals, I.reports, I.rentM],
      tabs: [I.admin, I.approvals, I.rentM, I.repairsM],
      more: [I.admin, I.approvals, I.reports, ...managerMore],
    };
  }
  return {
    primary: manager,
    tabs: pendingOnboarding ? [I.onboarding, I.browse, I.saved, I.notifications] : [I.portfolio, I.rentM, I.repairsM, I.viewingsM],
    more: managerMore,
  };
};

// Active state that understands "?tab=" and "?view=" links.
export const isNavActive = (item, location) => {
  const [path, query] = item.to.split("?");
  const params = new URLSearchParams(location.search);
  if (path === "/") {
    if (location.pathname !== "/") return false;
    const wantMap = query?.includes("view=map");
    return wantMap ? params.get("view") === "map" : params.get("view") !== "map";
  }
  if (path === "/tenant-dashboard") {
    if (location.pathname !== path) return false;
    const tab = params.get("tab") || "overview";
    const want = query ? new URLSearchParams(query).get("tab") : "overview";
    return tab === want;
  }
  if (path === "/admin") return location.pathname === "/admin";
  return location.pathname.startsWith(path);
};
