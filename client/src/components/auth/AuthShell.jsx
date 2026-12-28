import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import OasisLogo from "@/components/brand/OasisLogo";
import ThemeToggle from "@/components/ThemeToggle";

/** Full-page backdrop with the sign-in or sign-up card in the middle. */
const AuthShell = ({ children, tagline, wide = false }) => {
  const reduce = useReducedMotion();
  const drift = (x, y, d) => (reduce ? {} : { animate: { x: [0, x, 0], y: [0, y, 0] }, transition: { duration: d, repeat: Infinity, ease: "easeInOut" } });
  return (
    <div className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-background">
      {/* Background */}
      <div aria-hidden="true" className="app-backdrop" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
        <motion.div {...drift(40, 30, 18)} className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-primary/25 blur-3xl" />
        <motion.div {...drift(-30, 40, 22)} className="absolute -right-16 top-1/3 h-96 w-96 rounded-full bg-[color-mix(in_oklch,var(--oasis-sand,var(--accent)),transparent_15%)] blur-3xl" />
        <motion.div {...drift(20, -30, 26)} className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <svg className="absolute inset-x-0 bottom-0 h-40 w-full text-primary/15 sm:h-52" viewBox="0 0 1440 220" preserveAspectRatio="none">
          <path fill="currentColor" d="M0 160h60v-40h40v40h30V90h50v70h40v-30l30-24 30 24v30h60V70h46v90h34v-46h44v46h60l40-36 40 36h40V96h60v64h40v-30h50v30h56V60h50v100h40l34-30 34 30h60v-56h44v56h60v-36h40v36h46V84h40v76h70V220H0z" />
        </svg>
      </div>

      {/* Top bar */}
      <div className="relative z-20 flex items-center justify-between p-4 sm:p-6">
        <Link
          to="/landing"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-2 text-xs font-semibold text-muted-foreground backdrop-blur transition hover:-translate-y-0.5 hover:text-foreground hover:shadow-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to site
        </Link>
        <ThemeToggle />
      </div>

      {/* Centred card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-2 sm:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className={wide ? "w-full max-w-xl" : "w-full max-w-md"}
        >
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <Link to="/landing" aria-label="Oasis home">
              <OasisLogo size="lg" showText={false} />
            </Link>
            <p className="font-heading text-2xl font-extrabold tracking-tight text-foreground">Oasis</p>
            {tagline && <p className="max-w-sm text-sm text-muted-foreground">{tagline}</p>}
          </div>
          {children}
        </motion.div>
      </main>
    </div>
  );
};

AuthShell.propTypes = { children: PropTypes.node, tagline: PropTypes.string, wide: PropTypes.bool };

export default AuthShell;
