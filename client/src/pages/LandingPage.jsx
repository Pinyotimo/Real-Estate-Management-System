import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Flag,
  HandCoins,
  KeyRound,
  MapPin,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCog,
  Wallet,
  Wrench,
} from "lucide-react";

import API from "@/api";
import OasisLogo from "@/components/brand/OasisLogo";
import ThemeToggle from "@/components/ThemeToggle";
import PropertyCard from "@/components/PropertyList/PropertyCard";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { formatKES } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#roles", label: "Who it's for" },
  { href: "#safety", label: "Safety" },
  { href: "#homes", label: "Homes" },
];

const fadeUp = (reduce, delay = 0) =>
  reduce
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-60px" },
        transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
      };

/* Counts up once when it scrolls into view. */
const CountUp = ({ to, suffix = "", prefix = "" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return undefined;
    const c = animate(0, to, { duration: 1.4, ease: "easeOut", onUpdate: (v) => setVal(Math.round(v)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {val.toLocaleString()}
      {suffix}
    </span>
  );
};

/* Hero graphic: a stylised map of Nairobi estates with pins, plus floating cards
   for a verified listing, a rent receipt and a repair update. All SVG + CSS. */
const HeroGraphic = () => {
  const reduce = useReducedMotion();
  const float = (d = 0, y = 10) =>
    reduce ? {} : { animate: { y: [0, -y, 0] }, transition: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: d } };
  const pins = [
    { x: 118, y: 92, p: "45k" },
    { x: 250, y: 66, p: "120k" },
    { x: 196, y: 168, p: "32k" },
    { x: 322, y: 150, p: "85k" },
    { x: 86, y: 196, p: "18k" },
  ];
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-xl" aria-hidden="true">
      <div className="absolute inset-[6%] overflow-hidden rounded-[2rem] border border-border bg-card shadow-2xl shadow-primary/10">
        <svg viewBox="0 0 400 280" className="h-full w-full">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="var(--border)" strokeWidth="0.6" />
            </pattern>
            <linearGradient id="water" x1="0" x2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity="0.18" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill="var(--muted)" opacity="0.35" />
          <rect width="400" height="280" fill="url(#grid)" />
          <path d="M-10 230 C 80 200, 140 250, 220 220 S 360 190, 420 215 L 420 290 L -10 290 Z" fill="url(#water)" />
          <path d="M0 120 C 90 110, 160 140, 230 118 S 340 80, 400 96" fill="none" stroke="var(--primary)" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
          <path d="M150 0 C 160 70, 140 150, 175 280" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.25" strokeWidth="4" strokeLinecap="round" />
          <path d="M300 0 C 280 90, 320 180, 290 280" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" />
          {[
            [40, 40, 50, 34],
            [210, 24, 60, 26],
            [330, 200, 50, 40],
            [30, 140, 40, 30],
            [240, 190, 36, 24],
          ].map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill="var(--primary)" opacity="0.07" />
          ))}
          {pins.map((p, i) => (
            <g key={p.p} transform={`translate(${p.x} ${p.y})`}>
              {!reduce && (
                <circle r="10" fill="var(--primary)" opacity="0.25">
                  <animate attributeName="r" values="6;20;6" dur="3s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.35;0;0.35" dur="3s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
                </circle>
              )}
              <rect x="-20" y="-30" width="40" height="18" rx="9" fill="var(--primary)" />
              <text y="-17.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--primary-foreground)">
                {p.p}
              </text>
              <circle r="4" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" />
            </g>
          ))}
        </svg>
      </div>

      <motion.div {...float(0, 8)} className="absolute left-0 top-[10%] w-48 rounded-2xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur sm:w-56">
        <div className="mb-2 h-16 rounded-xl bg-gradient-to-br from-primary/30 via-primary/10 to-[color-mix(in_oklch,var(--oasis-sand,var(--accent)),transparent_20%)]" />
        <p className="text-xs font-semibold text-foreground">2-bed, Kilimani</p>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs font-bold text-primary">KES 65,000/mo</span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            <BadgeCheck className="h-3 w-3" /> Verified
          </span>
        </div>
      </motion.div>

      <motion.div {...float(1.2, 10)} className="absolute bottom-[6%] right-0 w-52 rounded-2xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur sm:w-60">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-foreground">Rent confirmed</p>
            <p className="text-[11px] text-muted-foreground">December · Unit 4A</p>
          </div>
          <span className="ml-auto text-xs font-bold tabular-nums">{formatKES(45000)}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-emerald-500"
            initial={reduce ? false : { width: "10%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 2.2, delay: 0.6, ease: "easeOut" }}
          />
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">Balance KES 0 · Deposit held in full</p>
      </motion.div>

      <motion.div {...float(2.2, 6)} className="absolute right-[4%] top-[2%] flex items-center gap-2 rounded-full border border-border bg-card/95 px-3 py-2 shadow-lg backdrop-blur">
        <Wrench className="h-3.5 w-3.5 text-primary" />
        <span className="text-[11px] font-medium text-foreground">Plumber booked for Tue</span>
      </motion.div>
    </div>
  );
};

const STEPS = [
  { icon: Search, title: "Search", body: "Filter by estate, budget and bedrooms, or browse the map." },
  { icon: CalendarCheck, title: "Book a viewing", body: "Pick a day and time. The landlord or agent confirms in the app." },
  { icon: KeyRound, title: "Get your lease", body: "After the viewing, you're added to the unit with your email." },
  { icon: FileText, title: "Read the house rules", body: "Download them as a PDF and accept them in the app." },
  { icon: Wallet, title: "Pay deposit and rent", body: "Pay through the app so every shilling is on record." },
  { icon: ClipboardCheck, title: "Move-in checklist", body: "Note anything broken on day one. It protects your deposit." },
  { icon: Wrench, title: "Live and report repairs", body: "Report a problem and follow each step until it's fixed." },
];

const ROLES = [
  {
    icon: KeyRound,
    title: "Tenants",
    points: ["Balance, deposit and receipts in one place", "Pay by card (test mode) or log M-Pesa codes", "Repairs with a progress timeline", "Deposit refund you can agree or dispute"],
    cta: { to: "/register", label: "Find a home" },
  },
  {
    icon: Building2,
    title: "Landlords",
    points: ["Rent roll per household, with arrears", "Collection, occupancy and arrears charts", "Deposit deductions with a record", "Export rent and payments to CSV"],
    cta: { to: "/register", label: "List your property" },
  },
  {
    icon: UserCog,
    title: "Agents",
    points: ["Manage units for several landlords", "Confirm viewings and payments", "Schedule and update repairs", "Verified badge once approved"],
    cta: { to: "/register", label: "Join as an agent" },
  },
];

const SAFETY = [
  { icon: BadgeCheck, title: "Verified listers", body: "Landlords and agents are checked by an admin before they can publish homes." },
  { icon: ShieldAlert, title: "No pay before viewing", body: "We warn on every listing: never send a deposit for a home you haven't seen." },
  { icon: HandCoins, title: "Checked payment details", body: "Tenants only see a Paybill or account an admin has checked. Changes are re-checked." },
  { icon: Flag, title: "Report a listing", body: "Spot a scam or a home that's already let? Report it and an admin reviews it." },
];

const FEATURES = [
  { icon: MapPin, title: "Map search", body: "See homes on a map of Nairobi and beyond." },
  { icon: CreditCard, title: "Paystack checkout", body: "Card payments in test mode while live keys are set up." },
  { icon: BellRing, title: "Notifications", body: "Viewings, payments and repairs, as they happen." },
  { icon: FileSpreadsheet, title: "CSV exports", body: "Statements, rent rolls, payments and repairs." },
  { icon: ShieldCheck, title: "Audit trail", body: "Who changed what, and when, for money and approvals." },
  { icon: Sparkles, title: "Themes", body: "Oasis, Savanna and classic, in light or dark." },
];

const LandingPage = () => {
  const reduce = useReducedMotion();
  const { user } = useAuth();
  const [homes, setHomes] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    API.get("/properties", { params: { sort: "newest", available: "true" } })
      .then(({ data }) => alive && setHomes((data.data || []).slice(0, 3)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const home = user ? (user.role === "tenant" ? "/tenant-dashboard" : "/") : "/";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/landing" aria-label="Oasis home">
            <OasisLogo size="sm" />
          </Link>
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Sections">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild size="sm" className="gap-1.5">
                <Link to={home}>
                  Open Oasis <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="top" className="pb-6">
                <SheetHeader>
                  <SheetTitle>Oasis</SheetTitle>
                </SheetHeader>
                <nav className="grid gap-1 px-4" aria-label="Sections">
                  {NAV.map((n) => (
                    <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-base font-medium hover:bg-muted">
                      {n.label}
                    </a>
                  ))}
                  {!user && (
                    <Link to="/login" className="rounded-xl px-3 py-3 text-base font-medium hover:bg-muted">
                      Sign in
                    </Link>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <motion.div
            className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-primary/20 blur-3xl"
            animate={reduce ? undefined : { x: [0, 40, 0], y: [0, 30, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -right-24 top-24 h-[22rem] w-[22rem] rounded-full bg-[color-mix(in_oklch,var(--oasis-sand,var(--accent)),transparent_10%)] blur-3xl"
            animate={reduce ? undefined : { x: [0, -30, 0], y: [0, 40, 0] }}
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div>
            <motion.p {...fadeUp(reduce)} className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified landlords. Payments on record.
            </motion.p>
            <motion.h1 {...fadeUp(reduce, 0.05)} className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Renting in Kenya,{" "}
              <span className="bg-gradient-to-r from-primary to-[color-mix(in_oklch,var(--primary),var(--oasis-sand,var(--accent))_55%)] bg-clip-text text-transparent">
                without the guesswork
              </span>
            </motion.h1>
            <motion.p {...fadeUp(reduce, 0.1)} className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              Find a home, book a viewing, pay rent and deposit, and follow repairs, all in one place. Landlords and agents see
              every household's balance at a glance.
            </motion.p>
            <motion.div {...fadeUp(reduce, 0.15)} className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="gap-2 rounded-xl">
                <Link to="/">
                  <Search className="h-4 w-4" /> Browse homes
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="gap-2 rounded-xl">
                <Link to="/?view=map">
                  <MapPin className="h-4 w-4" /> Open the map
                </Link>
              </Button>
            </motion.div>
            <motion.dl {...fadeUp(reduce, 0.2)} className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                { n: 17, s: "+", l: "demo homes" },
                { n: 7, s: "", l: "move-in steps" },
                { n: 100, s: "%", l: "payments on record" },
              ].map((x) => (
                <div key={x.l}>
                  <dt className="sr-only">{x.l}</dt>
                  <dd className="text-2xl font-bold text-foreground sm:text-3xl">
                    <CountUp to={x.n} suffix={x.s} />
                  </dd>
                  <p className="text-xs text-muted-foreground">{x.l}</p>
                </div>
              ))}
            </motion.dl>
          </div>
          <motion.div initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <HeroGraphic />
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-border bg-muted/30 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div {...fadeUp(reduce)} className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">For new tenants</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">From search to settled, step by step</h2>
            <p className="mt-2 text-muted-foreground">Your tenant page walks you through each step and shows what's next.</p>
          </motion.div>
          <ol className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                {...fadeUp(reduce, i * 0.06)}
                className="group relative rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <s.icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-3 text-sm font-semibold">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.body}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.h2 {...fadeUp(reduce)} className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            One place for everyone in the building
          </motion.h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {ROLES.map((r, i) => (
              <motion.div
                key={r.title}
                {...fadeUp(reduce, i * 0.08)}
                className="relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 transition hover:shadow-xl"
              >
                <div aria-hidden="true" className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                  <r.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-xl font-semibold">{r.title}</h3>
                <ul className="mt-3 flex-1 space-y-2">
                  {r.points.map((p) => (
                    <li key={p} className="flex gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {p}
                    </li>
                  ))}
                </ul>
                <Button asChild variant="outline" className="mt-5 w-fit gap-1.5 rounded-xl">
                  <Link to={r.cta.to}>
                    {r.cta.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="scroll-mt-20 py-4 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            {...fadeUp(reduce)}
            className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary to-[color-mix(in_oklch,var(--primary),black_35%)] p-6 text-primary-foreground sm:p-10"
          >
            <svg aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 opacity-15" viewBox="0 0 100 100">
              <path d="M50 5 L88 20 V48 C88 72 70 88 50 95 C30 88 12 72 12 48 V20 Z" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M34 50 L46 62 L68 38" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="relative max-w-2xl">
              <p className="text-sm font-semibold opacity-80">Legitimacy and fraud</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Built to stop rental scams</h2>
              <p className="mt-2 opacity-85">Fake listings and "pay the deposit to hold it" tricks cost renters every month. Oasis is designed around them.</p>
            </div>
            <div className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SAFETY.map((s) => (
                <div key={s.title} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <s.icon className="h-5 w-5" />
                  <h3 className="mt-2 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm opacity-85">{s.body}</p>
                </div>
              ))}
            </div>
            <Button asChild variant="secondary" className="relative mt-6 gap-1.5 rounded-xl">
              <Link to="/safety">
                Read the safety guide <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fadeUp(reduce, (i % 3) * 0.06)} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                <f.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Homes */}
      {homes.length > 0 && (
        <section id="homes" className="scroll-mt-20 border-t border-border bg-muted/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <motion.h2 {...fadeUp(reduce)} className="text-3xl font-bold tracking-tight sm:text-4xl">
                Newly listed
              </motion.h2>
              <Button asChild variant="outline" className="gap-1.5 rounded-xl">
                <Link to="/">
                  See all homes <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {homes.map((p, i) => (
                <motion.div key={p._id} {...fadeUp(reduce, i * 0.08)}>
                  <PropertyCard property={p} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-16 sm:py-20">
        <motion.div {...fadeUp(reduce)} className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ready to move in, or to list?</h2>
          <p className="mt-2 text-muted-foreground">Create a free account. Landlords and agents are verified before their homes go live.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-xl">
              <Link to="/register">Create an account</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-xl">
              <Link to="/login">I have an account</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <OasisLogo size="sm" />
          <nav className="flex flex-wrap gap-4" aria-label="Footer">
            <Link to="/" className="hover:text-foreground">
              Homes
            </Link>
            <Link to="/safety" className="hover:text-foreground">
              Safety
            </Link>
            <Link to="/register" className="hover:text-foreground">
              List a property
            </Link>
          </nav>
          <p className={cn("text-xs")}>© {new Date().getFullYear()} Oasis Property Management · Nairobi</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
