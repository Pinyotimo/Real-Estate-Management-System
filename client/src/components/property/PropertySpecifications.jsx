import PropTypes from "prop-types";
import { Bath, BedDouble, Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { bedroomLabel } from "./status";

/**
 * Bedrooms, bathrooms and floor area.
 * `inline` is the one-line version for cards; `tiles` is the large strip on the property page.
 */
const PropertySpecifications = ({ property, variant = "inline", className }) => {
  const { bedrooms, bathrooms, squareMeters, houseType } = property;
  const beds = bedroomLabel(bedrooms, houseType);
  const items = [
    beds && { key: "beds", icon: BedDouble, label: "Bedrooms", value: beds, big: bedrooms || "—", unit: bedrooms ? (bedrooms === 1 ? "bedroom" : "bedrooms") : beds },
    bathrooms > 0 && { key: "baths", icon: Bath, label: "Bathrooms", value: `${bathrooms} bath${bathrooms === 1 ? "" : "s"}`, big: bathrooms, unit: bathrooms === 1 ? "bathroom" : "bathrooms" },
    squareMeters > 0 && { key: "size", icon: Ruler, label: "Floor area", value: `${squareMeters} m²`, big: squareMeters, unit: "m²" },
  ].filter(Boolean);
  if (!items.length) return null;

  if (variant === "tiles")
    return (
      <dl className={cn("grid divide-x divide-border rounded-2xl border border-border", className)} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ key, icon: Icon, label, big, unit }) => (
          <div key={key} className="flex flex-col items-center gap-1 px-2 py-3.5 text-center">
            <Icon className="h-5 w-5 text-primary" aria-hidden />
            <dt className="sr-only">{label}</dt>
            <dd className="text-sm text-muted-foreground">
              <span className="font-bold tabular-nums text-foreground">{big}</span> {unit}
            </dd>
          </div>
        ))}
      </dl>
    );

  return (
    <p className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-muted-foreground", className)}>
      {items.map(({ key, icon: Icon, label, value }) => (
        <span key={key} className="inline-flex items-center gap-1.5" title={label}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden />
          <span className="font-semibold text-foreground/85">{value}</span>
        </span>
      ))}
    </p>
  );
};
PropertySpecifications.propTypes = { property: PropTypes.object.isRequired, variant: PropTypes.oneOf(["inline", "tiles"]), className: PropTypes.string };

export default PropertySpecifications;
