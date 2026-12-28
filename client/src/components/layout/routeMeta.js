// Page titles and section names shown in the top bar.
const ROUTES = [
  ["/", "Find a home", "Browse"],
  ["/favourites", "Saved homes", "Browse"],
  ["/properties/", "Home details", "Browse", true],
  ["/tenant-dashboard", "My home", "Tenant"],
  ["/agent-dashboard", "Portfolio", "Manage"],
  ["/analytics", "Analytics", "Manage"],
  ["/manage/rent", "Rent & deposits", "Manage"],
  ["/manage/repairs", "Repairs", "Manage"],
  ["/manage/viewings", "Viewings", "Manage"],
  ["/my-properties", "My listings", "Manage"],
  ["/add", "Add a listing", "Manage"],
  ["/onboarding", "Onboarding", "Account"],
  ["/admin/onboarding", "Approvals", "Admin"],
  ["/admin/reports", "Listing reports", "Admin"],
  ["/safety", "Safety tips", "Help"],
  ["/admin", "Admin dashboard", "Admin"],
  ["/notifications", "Notifications", "Account"],
  ["/profile", "My profile", "Account"],
  ["/settings", "Settings", "Account"],
];

export const routeMeta = (pathname) => {
  if (/^\/properties\/[^/]+\/edit/.test(pathname)) return { title: "Edit listing", section: "Manage" };
  const hit = ROUTES.find(([path, , , prefix]) => (prefix ? pathname.startsWith(path) : pathname === path));
  if (hit) return { title: hit[1], section: hit[2] };
  return { title: "Oasis", section: "Oasis" };
};
