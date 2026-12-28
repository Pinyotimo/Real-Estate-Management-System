import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

import AppHeader from "./AppHeader";
import MobileTabBar from "./MobileTabBar";
import { routeMeta } from "./routeMeta";
import OasisLogo from "@/components/brand/OasisLogo";

const FOOTER_COLUMNS = [
  { title: "Find a home", links: [["All homes", "/"], ["To rent", "/?listingType=For+Rent"], ["To buy", "/?listingType=For+Sale"], ["Map", "/?view=map"]] },
  { title: "Your account", links: [["Saved homes", "/favourites"], ["Notifications", "/notifications"], ["Profile", "/profile"], ["Settings", "/settings"]] },
  { title: "Help", links: [["Safety tips", "/safety"], ["List your property", "/register"], ["About Oasis", "/landing"]] },
];

const Layout = () => {
  const { pathname } = useLocation();
  const scrollRef = useRef(null);

  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      if (scrollRef.current) scrollRef.current.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const { title } = routeMeta(pathname);
    document.title = title && title !== "Oasis" ? `${title} · Oasis` : "Oasis Property Management";
  }, [pathname]);

  return (
    <div className="relative flex min-h-screen flex-col bg-background font-sans text-foreground antialiased selection:bg-primary/20">
      <div aria-hidden="true" className="app-backdrop" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <div ref={scrollRef} className="scroll-progress" style={{ transform: "scaleX(0)" }} />

      <AppHeader />

      <AnimatePresence mode="wait">
        <motion.main
          key={pathname}
          id="main-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full flex-1 pb-24 lg:pb-8"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      <footer className="relative z-10 mb-16 border-t border-border bg-card lg:mb-0" role="contentinfo">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
          <div className="space-y-3">
            <OasisLogo size="sm" />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Homes from verified landlords and agents, with rent, deposits and repairs in one place.
            </p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">{col.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {col.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-muted-foreground transition-colors hover:text-primary">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} Oasis Property Management</span>
            <p className="flex items-start gap-1.5 sm:items-center">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary sm:mt-0" />
              Never pay rent or a deposit before viewing. Pay only to the Paybill shown in Oasis.
            </p>
          </div>
        </div>
      </footer>

      <MobileTabBar />
    </div>
  );
};

export default Layout;
