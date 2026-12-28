import { lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowUpDown,
  BedDouble,
  LayoutGrid,
  Map as MapIcon,
  Download,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";

import API from "../../api";
import FilterForm from "./FilterForm";
import PropertyCard from "./PropertyCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AuthContext } from "@/context/AuthContext";
import { formatKES, isManagerRole } from "@/lib/format";
import { cn } from "@/lib/utils";
import { downloadCSV } from "@/lib/exporters";

// The map (Leaflet) loads only when someone opens the map view.
const MapView = lazy(() => import("@/components/maps/MapView"));

const INITIAL_FILTERS = {
  keyword: "",
  houseType: "all",
  propertyCategory: "all",
  listingType: "all",
  county: "",
  estate: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "all",
  sort: "newest",
  available: "",
  view: "",
};

const BUDGETS = [
  { label: "Any budget", value: "" },
  { label: "Up to KES 15,000", value: "15000" },
  { label: "Up to KES 30,000", value: "30000" },
  { label: "Up to KES 50,000", value: "50000" },
  { label: "Up to KES 80,000", value: "80000" },
  { label: "Up to KES 150,000", value: "150000" },
  { label: "Up to KES 300,000", value: "300000" },
];

const POPULAR_AREAS = ["Kilimani", "Westlands", "Kileleshwa", "South B", "Ruaka", "Syokimau", "Upper Hill"];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "bedrooms", label: "Most bedrooms" },
];

const CHIP_LABELS = {
  keyword: (v) => `“${v}”`,
  listingType: (v) => v,
  county: (v) => v,
  estate: (v) => v,
  propertyCategory: (v) => v,
  houseType: (v) => v,
  bedrooms: (v) => `${v}+ beds`,
  minPrice: (v) => `From ${formatKES(v, { compact: true })}`,
  maxPrice: (v) => `Up to ${formatKES(v, { compact: true })}`,
  available: () => "Available now",
};

const clean = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([k, v]) => v !== "" && v !== "all" && v !== null && v !== undefined && !(k === "sort" && v === "newest")
    )
  );

const fromParams = (params) => {
  const next = { ...INITIAL_FILTERS };
  Object.keys(INITIAL_FILTERS).forEach((k) => {
    const v = params.get(k);
    if (v !== null) next[k] = v;
  });
  return next;
};

const PropertyList = () => {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(() => fromParams(searchParams));
  const [sheetOpen, setSheetOpen] = useState(false);

  const applied = useMemo(() => fromParams(searchParams), [searchParams]);

  const fetchProperties = useCallback(async (params) => {
    setLoading(true);
    try {
      const { view: _view, ...query } = clean(params);
      const { data } = await API.get("/properties", { params: query });
      setProperties(data.data || []);
    } catch {
      toast.error("We couldn't load homes. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(applied);
  }, [applied, fetchProperties]);

  const apply = (next) => {
    setFilters(next);
    setSearchParams(clean(next), { replace: false });
  };

  const setField = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
  const handleInputChange = (e) => setField(e.target.name, e.target.value);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    apply(filters);
  };

  const handleSheetSearch = (e) => {
    e.preventDefault();
    apply(filters);
    setSheetOpen(false);
  };

  const handleReset = () => {
    apply(INITIAL_FILTERS);
    setSheetOpen(false);
  };

  const removeChip = (key) => apply({ ...applied, [key]: INITIAL_FILTERS[key] });

  const chips = Object.entries(clean(applied)).filter(([k]) => k !== "sort" && k !== "view" && CHIP_LABELS[k]);
  const mapView = applied.view === "map";
  const [activeId, setActiveId] = useState(null);
  const moreFilterCount = ["county", "estate", "propertyCategory", "houseType", "minPrice"].filter(
    (k) => applied[k] && applied[k] !== "all"
  ).length;

  const handleExportCSV = () => {
    if (!properties.length) return;
    downloadCSV(`oasis-listings-${new Date().toISOString().slice(0, 10)}`, [
      { label: "Title", key: "title" },
      { label: "Listing type", key: "listingType" },
      { label: "Category", key: "propertyCategory" },
      { label: "House type", key: "houseType" },
      { label: "County", key: "county" },
      { label: "Estate", key: "estate" },
      { label: "Price (KES)", key: "price" },
      { label: "Deposit (months)", key: "depositMonths" },
      { label: "Bedrooms", key: "bedrooms" },
      { label: "Bathrooms", key: "bathrooms" },
      { label: "Size (m2)", key: "squareMeters" },
      { label: "Status", value: (p) => p.status || "available" },
      { label: "Verified lister", value: (p) => (p.verifiedLister ? "Yes" : "No") },
    ], properties);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Search hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[color-mix(in_oklch,var(--primary),transparent_88%)] via-card to-[color-mix(in_oklch,var(--oasis-sand,var(--accent)),transparent_40%)] p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background/70 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Verified landlords and agents
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">Find your next home</h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            Search by area, budget and bedrooms. Save the homes you like and book a viewing.
          </p>
        </div>

        <form
          onSubmit={handleQuickSearch}
          className="relative mt-5 grid gap-2.5 rounded-2xl border border-border bg-background/90 p-2.5 shadow-sm backdrop-blur sm:grid-cols-[1.6fr_1fr_0.8fr_auto] sm:items-center"
          role="search"
        >
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="keyword"
              value={filters.keyword}
              onChange={handleInputChange}
              placeholder="Area, estate or building"
              aria-label="Area, estate or building"
              className="h-10 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0 sm:border-r sm:rounded-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:contents">
            <NativeSelect
              icon={Wallet}
              aria-label="Budget"
              value={filters.maxPrice}
              onChange={(e) => setField("maxPrice", e.target.value)}
            >
              {BUDGETS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              icon={BedDouble}
              aria-label="Bedrooms"
              value={filters.bedrooms}
              onChange={(e) => setField("bedrooms", e.target.value)}
            >
              <option value="all">Any beds</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={String(n)}>
                  {n}+ beds
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="h-10 flex-1 gap-2 px-5 sm:flex-none">
              <Search className="h-4 w-4" /> Search
            </Button>
            <Button
              type="button"
              variant="outline"
              className="relative h-10 gap-2"
              onClick={() => {
                setFilters(applied);
                setSheetOpen(true);
              }}
              aria-label="More filters"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="sm:hidden lg:inline">Filters</span>
              {moreFilterCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {moreFilterCount}
                </span>
              )}
            </Button>
          </div>
        </form>

        <div className="relative mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {["For Rent", "For Sale"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => apply({ ...applied, listingType: applied.listingType === t ? "all" : t })}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                applied.listingType === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background/70 text-text-secondary hover:bg-background"
              )}
            >
              {t === "For Rent" ? "To rent" : "To buy"}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-border" aria-hidden="true" />
          {POPULAR_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => apply({ ...applied, keyword: area })}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                applied.keyword === area
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
              )}
            >
              {area}
            </button>
          ))}
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {loading ? (
              "Searching…"
            ) : (
              <>
                <span className="font-semibold text-foreground">{properties.length}</span>{" "}
                {properties.length === 1 ? "home" : "homes"}
              </>
            )}
          </p>
          {chips.map(([key, value]) => (
            <button
              key={key}
              type="button"
              onClick={() => removeChip(key)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-foreground hover:bg-muted"
              aria-label={`Remove filter ${CHIP_LABELS[key](value)}`}
            >
              {CHIP_LABELS[key](value)} <X className="h-3 w-3 text-muted-foreground" />
            </button>
          ))}
          {chips.length > 1 && (
            <button type="button" onClick={handleReset} className="text-xs font-medium text-primary hover:underline">
              Clear all
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[var(--primary)]"
              checked={applied.available === "true"}
              onChange={(e) => apply({ ...applied, available: e.target.checked ? "true" : "" })}
            />
            Available now
          </label>
          <div className="flex rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Show as">
            <Button
              size="sm"
              variant={mapView ? "ghost" : "secondary"}
              className="h-8 gap-1.5"
              aria-pressed={!mapView}
              onClick={() => apply({ ...applied, view: "" })}
            >
              <LayoutGrid className="h-4 w-4" /> <span className="hidden sm:inline">Grid</span>
            </Button>
            <Button
              size="sm"
              variant={mapView ? "secondary" : "ghost"}
              className="h-8 gap-1.5"
              aria-pressed={mapView}
              onClick={() => apply({ ...applied, view: "map" })}
            >
              <MapIcon className="h-4 w-4" /> <span className="hidden sm:inline">Map</span>
            </Button>
          </div>
          <NativeSelect
            icon={ArrowUpDown}
            aria-label="Sort homes"
            className="w-40 sm:w-48"
            value={applied.sort}
            onChange={(e) => apply({ ...applied, sort: e.target.value })}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </NativeSelect>
          {isManagerRole(user?.role) && (
            <Button
              variant="outline"
              size="icon-lg"
              onClick={handleExportCSV}
              disabled={loading || !properties.length}
              title="Export to CSV"
              aria-label="Export to CSV"
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {mapView && !loading && properties.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <Suspense fallback={<Skeleton className="h-[60vh] rounded-2xl" />}>
            <MapView properties={properties} activeId={activeId} onSelect={(p) => setActiveId(p._id)} className="h-[55vh] lg:h-[70vh]" />
          </Suspense>
          <div className="grid max-h-[70vh] gap-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
            <p className="text-xs text-muted-foreground">
              Map areas are approximate until you book a viewing. The exact address is shared by the landlord or agent.
            </p>
            {properties.map((p) => (
              <div
                key={p._id}
                onMouseEnter={() => setActiveId(p._id)}
                className={cn("rounded-2xl transition-shadow", activeId === p._id && "ring-2 ring-primary")}
              >
                <PropertyCard property={p} compact />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {mapView && !loading && properties.length > 0 ? null : loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="gap-3 overflow-hidden rounded-[20px] p-0">
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <Card className="mx-auto max-w-lg items-center gap-3 p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <SearchX className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-foreground">No homes match yet</h2>
          <p className="text-sm text-muted-foreground">
            Try a nearby area, a higher budget or fewer filters. New homes are listed every week.
          </p>
          <Button variant="secondary" onClick={handleReset} className="gap-2">
            <RotateCcw className="h-4 w-4" /> Clear filters
          </Button>
        </Card>
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div layout className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property, idx) => (
              <motion.div
                className="h-full"
                key={property._id || idx}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25, delay: Math.min(idx, 8) * 0.03 }}
              >
                <PropertyCard property={property} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" /> Filters
            </SheetTitle>
            <SheetDescription>Location, type of home, size and price.</SheetDescription>
          </SheetHeader>
          <div className="px-5 pb-0">
            <FilterForm
              embedded
              filters={filters}
              onInputChange={handleInputChange}
              onSearch={handleSheetSearch}
              onReset={handleReset}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default PropertyList;
