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
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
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
import { AMENITY_FILTERS } from "./amenityFilters";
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
  amenities: "",
  view: "",
};

const PAGE_SIZE = 12;

const BUDGETS = [
  { label: "Any price", value: "" },
  { label: "Up to 15K", value: "15000" },
  { label: "Up to 30K", value: "30000" },
  { label: "Up to 50K", value: "50000" },
  { label: "Up to 80K", value: "80000" },
  { label: "Up to 150K", value: "150000" },
  { label: "Up to 300K", value: "300000" },
];

const POPULAR_AREAS = ["Kilimani", "Westlands", "Kileleshwa", "South B", "Ruaka", "Syokimau", "Upper Hill"];

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Lowest price" },
  { value: "price_desc", label: "Highest price" },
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

// A budget the person typed may come in either order; search with the lower one first.
const tidyPrices = (f) => {
  const min = Number(f.minPrice), max = Number(f.maxPrice);
  if (f.minPrice && f.maxPrice && min > max) return { ...f, minPrice: f.maxPrice, maxPrice: f.minPrice };
  return f;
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
      const query = clean(params);
      delete query.view;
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

  // Keep the search boxes in step with the address bar (Back, Forward, header search, footer links).
  const appliedKey = searchParams.toString();
  const [syncedKey, setSyncedKey] = useState(appliedKey);
  const [visible, setVisible] = useState(PAGE_SIZE);
  if (syncedKey !== appliedKey) {
    setSyncedKey(appliedKey);
    setFilters(applied);
    setVisible(PAGE_SIZE);
  }

  const apply = (next) => {
    const tidy = tidyPrices(next);
    setFilters(tidy);
    setSearchParams(clean(tidy), { replace: false });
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

  const removeChip = (key, value) => {
    if (key === "amenities") {
      const left = applied.amenities.split(",").filter((a) => a && a !== value).join(",");
      return apply({ ...applied, amenities: left });
    }
    return apply({ ...applied, [key]: INITIAL_FILTERS[key] });
  };

  const amenityLabel = (k) => AMENITY_FILTERS.find((a) => a.key === k)?.label || k;
  const chips = [
    ...Object.entries(clean(applied)).filter(([k]) => k !== "sort" && k !== "view" && CHIP_LABELS[k]).map(([k, v]) => ({ key: k, value: v, label: CHIP_LABELS[k](v) })),
    ...(applied.amenities ? applied.amenities.split(",").filter(Boolean).map((a) => ({ key: "amenities", value: a, label: amenityLabel(a) })) : []),
  ];
  const mapView = applied.view === "map";
  const [activeId, setActiveId] = useState(null);
  const moreFilterCount =
    ["county", "estate", "propertyCategory", "houseType", "minPrice"].filter((k) => applied[k] && applied[k] !== "all").length +
    (applied.amenities ? applied.amenities.split(",").filter(Boolean).length : 0);
  const shown = properties.slice(0, visible);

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
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-4 sm:px-6 lg:px-8">
      {/* Search, in a cream band across the page */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 border-b border-border/60 bg-cream text-cream-foreground">
        <div className={cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", mapView ? "py-4" : "py-8 sm:py-14")}>
          {!mapView && (
            <div className="max-w-3xl">
              <p className="text-sm text-muted-foreground">Oasis Property Management</p>
              <h1 className="mt-3 font-display text-4xl font-normal leading-[1.1] text-foreground sm:text-6xl">
                Find your next home, with verified landlords.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Search by area, budget and bedrooms. Save the homes you like and book a viewing.
              </p>
            </div>
          )}

          <div className={cn("max-w-4xl rounded-lg border border-border bg-card p-3 shadow-[0_18px_40px_-28px_rgb(21_30_52/0.45)] sm:p-4", !mapView && "mt-8")}>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Rent or buy">
              {[
                ["all", "All homes"],
                ["For Rent", "To rent"],
                ["For Sale", "To buy"],
              ].map(([value, label]) => {
                const on = (applied.listingType || "all") === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => apply({ ...applied, listingType: value })}
                    className={cn(
                      "rounded-md py-2 text-xs font-medium uppercase tracking-[0.08em] transition-colors",
                      on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleQuickSearch}
              className="mt-3 grid gap-2 rounded-lg border border-border p-2 sm:grid-cols-[1.7fr_1fr_1fr_auto] sm:items-center sm:gap-0"
              role="search"
            >
              <div className="relative sm:border-r sm:border-border">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground" />
                <Input
                  name="keyword"
                  value={filters.keyword}
                  onChange={handleInputChange}
                  placeholder="Search area, estate or building"
                  aria-label="Area, estate or building"
                  className="h-11 border-0 bg-transparent pl-11 shadow-none focus-visible:ring-0 dark:bg-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:contents">
                <NativeSelect
                  icon={Wallet}
                  aria-label="Budget"
                  className="sm:border-r sm:border-border [&_select]:h-11 [&_select]:border-0 [&_select]:bg-muted [&_select]:shadow-none sm:[&_select]:bg-transparent"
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
                  className="[&_select]:h-11 [&_select]:border-0 [&_select]:bg-muted [&_select]:shadow-none sm:[&_select]:bg-transparent"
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
              <div className="flex gap-2 sm:pl-2">
                <Button
                  type="button"
                  variant="outline"
                  className="relative h-11 gap-2"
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
                <Button type="submit" className="h-11 flex-1 px-6 sm:flex-none">
                  Explore homes
                </Button>
              </div>
            </form>
          </div>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <span className="shrink-0 text-xs text-muted-foreground">Popular:</span>
            {POPULAR_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                aria-pressed={applied.keyword === area}
                onClick={() => apply({ ...applied, keyword: applied.keyword === area ? "" : area })}
                className={cn(
                  "shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                  applied.keyword === area
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground/40"
                )}
              >
                {area}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-1 text-sm text-muted-foreground" aria-live="polite">
            {loading ? (
              "Searching…"
            ) : (
              <>
                <span className="font-display text-2xl text-foreground">{properties.length}</span>{" "}
                {properties.length === 1 ? "home" : "homes"}
              </>
            )}
          </p>
          {chips.map((c) => (
            <button
              key={`${c.key}-${c.value}`}
              type="button"
              onClick={() => removeChip(c.key, c.value)}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-foreground hover:bg-muted"
              aria-label={`Remove filter ${c.label}`}
            >
              {c.label} <X className="h-3 w-3 text-muted-foreground" />
            </button>
          ))}
          {chips.length > 1 && (
            <button type="button" onClick={handleReset} className="text-xs font-medium text-primary hover:underline">
              Clear all
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={applied.available === "true"}
            onClick={() => apply({ ...applied, available: applied.available === "true" ? "" : "true" })}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors",
              applied.available === "true"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", applied.available === "true" ? "bg-primary" : "bg-muted-foreground/40")} />
            Available now
          </button>
          <div className="flex shrink-0 rounded-md border border-border bg-card p-0.5" role="group" aria-label="Show as">
            <Button
              size="sm"
              variant={mapView ? "ghost" : "secondary"}
              className="h-8 gap-1.5"
              aria-pressed={!mapView}
              aria-label="Grid"
              onClick={() => apply({ ...applied, view: "" })}
            >
              <LayoutGrid className="h-4 w-4" /> <span className="hidden sm:inline">Grid</span>
            </Button>
            <Button
              size="sm"
              variant={mapView ? "secondary" : "ghost"}
              className="h-8 gap-1.5"
              aria-pressed={mapView}
              aria-label="Map"
              onClick={() => apply({ ...applied, view: "map" })}
            >
              <MapIcon className="h-4 w-4" /> <span className="hidden sm:inline">Map</span>
            </Button>
          </div>
          <NativeSelect
            icon={ArrowUpDown}
            aria-label="Sort homes"
            className="min-w-0 flex-1 sm:w-48 sm:flex-none [&_select]:h-9"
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
              size="icon"
              className="shrink-0"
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
            <MapView properties={properties} activeId={activeId} onSelect={(p) => setActiveId(p._id)} className="h-[50vh] rounded-2xl lg:h-[70vh]" />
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
            <Card key={i} className="gap-3 overflow-hidden rounded-2xl p-0">
              <Skeleton className="aspect-[29/20] w-full rounded-none" />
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
            {shown.map((property, idx) => (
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

      {!mapView && !loading && properties.length > visible && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-muted-foreground">
            Showing {shown.length} of {properties.length} homes
          </p>
          <Button variant="outline" className="px-6" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            Show more homes
          </Button>
        </div>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" /> Filters
            </SheetTitle>
            <SheetDescription>Narrow homes by place, type, size, price and amenities.</SheetDescription>
          </SheetHeader>
          <div className="px-5 pb-0">
            <FilterForm
              filters={filters}
              onInputChange={handleInputChange}
              onFieldChange={setField}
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
