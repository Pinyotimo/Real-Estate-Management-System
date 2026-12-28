import { useId, useMemo } from "react";
import PropTypes from "prop-types";
import { Banknote, Building, Home, MapPin, RotateCcw, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { KENYA_REGIONS, getEstatesForCounty } from "../../data/kenyaLocations";
import { ALL_HOUSE_TYPES, PROPERTY_CATEGORIES, getHouseTypesForCategory } from "../../data/propertyTypes";
import { AMENITY_FILTERS } from "./amenityFilters";

const Section = ({ title, children }) => (
  <fieldset className="space-y-2.5 border-b border-border pb-5 last:border-0">
    <legend className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</legend>
    {children}
  </fieldset>
);
Section.propTypes = { title: PropTypes.string.isRequired, children: PropTypes.node };

const Chip = ({ active, onClick, children, className }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
      active ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground hover:border-primary/40",
      className
    )}
  >
    {children}
  </button>
);
Chip.propTypes = { active: PropTypes.bool, onClick: PropTypes.func, children: PropTypes.node, className: PropTypes.string };

const LISTING = [
  ["all", "Rent or buy"],
  ["For Rent", "To rent"],
  ["For Sale", "To buy"],
];

// The "Filters" sheet on the home page. Every field writes straight into the
// search state held by PropertyList, so reopening the sheet shows what is applied.
const FilterForm = ({ filters, onInputChange, onFieldChange, onSearch, onReset }) => {
  const id = useId();
  const set = (name, value) => (onFieldChange ? onFieldChange(name, value) : onInputChange({ target: { name, value } }));

  const estates = useMemo(() => getEstatesForCounty(filters.county), [filters.county]);
  const houseTypes =
    filters.propertyCategory && filters.propertyCategory !== "all"
      ? getHouseTypesForCategory(filters.propertyCategory)
      : ALL_HOUSE_TYPES;
  const amenities = (filters.amenities || "").split(",").filter(Boolean);
  const toggleAmenity = (key) =>
    set("amenities", (amenities.includes(key) ? amenities.filter((a) => a !== key) : [...amenities, key]).join(","));
  const listing = filters.listingType || "all";

  return (
    <form onSubmit={onSearch} className="space-y-5 pt-1">
      <Section title="Looking to">
        <div className="grid grid-cols-3 gap-1 rounded-full border border-border bg-muted/50 p-1">
          {LISTING.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={listing === value}
              onClick={() => set("listingType", value)}
              className={cn(
                "rounded-full py-1.5 text-xs font-semibold transition-colors",
                listing === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Location">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="keyword"
            aria-label="Area, estate or building"
            placeholder="Area, estate or building"
            value={filters.keyword}
            onChange={onInputChange}
            className="h-10 pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NativeSelect
            icon={MapPin}
            aria-label="County"
            value={filters.county}
            onChange={(e) => {
              set("county", e.target.value);
              set("estate", "");
            }}
          >
            <option value="">Any county</option>
            {KENYA_REGIONS.map((r) => (
              <optgroup key={r.name} label={r.name}>
                {r.counties.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            ))}
          </NativeSelect>
          <div className="relative">
            <Building className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="estate"
              aria-label="Estate or town"
              placeholder="Estate or town"
              list={`${id}-estates`}
              value={filters.estate}
              onChange={onInputChange}
              className="h-10 pl-9"
            />
            <datalist id={`${id}-estates`}>
              {estates.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
          </div>
        </div>
      </Section>

      <Section title="Type of property">
        <div className="flex flex-wrap gap-2">
          <Chip
            active={!filters.propertyCategory || filters.propertyCategory === "all"}
            onClick={() => {
              set("propertyCategory", "all");
              set("houseType", "all");
            }}
          >
            Any
          </Chip>
          {Object.keys(PROPERTY_CATEGORIES).map((cat) => (
            <Chip
              key={cat}
              active={filters.propertyCategory === cat}
              onClick={() => {
                set("propertyCategory", cat);
                set("houseType", "all");
              }}
            >
              {cat}
            </Chip>
          ))}
        </div>
        <NativeSelect icon={Home} aria-label="House type" value={filters.houseType} onChange={(e) => set("houseType", e.target.value)}>
          <option value="all">Any house type</option>
          {houseTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </NativeSelect>
      </Section>

      <Section title="Bedrooms">
        <div className="flex flex-wrap gap-2">
          {["all", "1", "2", "3", "4"].map((b) => (
            <Chip
              key={b}
              active={(filters.bedrooms || "all") === b}
              onClick={() => set("bedrooms", b)}
              className="min-w-12 justify-center"
            >
              {b === "all" ? "Any" : `${b}+`}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Price (KES)">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["minPrice", "Lowest", "Lowest price in KES"],
            ["maxPrice", "Highest", "Highest price in KES"],
          ].map(([name, placeholder, label]) => (
            <div className="relative" key={name}>
              <Banknote className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                inputMode="numeric"
                min="0"
                name={name}
                aria-label={label}
                placeholder={placeholder}
                value={filters[name]}
                onChange={onInputChange}
                className="h-10 pl-9"
              />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Amenities">
        <div className="flex flex-wrap gap-2">
          {AMENITY_FILTERS.map(({ key, label, icon: Icon }) => (
            <Chip key={key} active={amenities.includes(key)} onClick={() => toggleAmenity(key)}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Availability">
        <Chip
          active={filters.available === "true"}
          onClick={() => set("available", filters.available === "true" ? "" : "true")}
        >
          <span className={cn("h-2 w-2 rounded-full", filters.available === "true" ? "bg-primary" : "bg-muted-foreground/40")} />
          Available now only
        </Chip>
      </Section>

      <div className="sticky bottom-0 -mx-5 flex items-center justify-between gap-3 border-t border-border bg-background px-5 py-3">
        <Button type="button" variant="ghost" onClick={onReset} className="gap-1.5">
          <RotateCcw className="h-4 w-4" />
          Clear all
        </Button>
        <Button type="submit" className="gap-2 rounded-full px-6">
          <Search className="h-4 w-4" />
          Show homes
        </Button>
      </div>
    </form>
  );
};

FilterForm.propTypes = {
  filters: PropTypes.object.isRequired,
  onInputChange: PropTypes.func.isRequired,
  onFieldChange: PropTypes.func,
  onSearch: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
};

export default FilterForm;
