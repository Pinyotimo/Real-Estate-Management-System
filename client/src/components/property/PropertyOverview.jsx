import PropTypes from "prop-types";
import { CalendarDays, Home, Layers, MapPin, Receipt, Sparkles, Wallet } from "lucide-react";
import { formatDate, formatKES } from "@/lib/format";
import PropertyStatusBadge from "./PropertyStatusBadge";
import PropertySpecifications from "./PropertySpecifications";
import PropertyPrice from "./PropertyPrice";
import VerificationBadge from "./VerificationBadge";
import { isForSale } from "./status";

const Row = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3 py-2.5">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground">
      <Icon className="h-4 w-4" aria-hidden />
    </span>
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="ml-auto text-right text-sm font-semibold text-foreground">{value}</dd>
  </div>
);
Row.propTypes = { icon: PropTypes.elementType, label: PropTypes.string, value: PropTypes.node };

/** Title, location, status and the key facts of a listing, laid out like a property sheet. */
const PropertyOverview = ({ property }) => {
  const { title, estate, county, propertyCategory, houseType, condition, availableFrom, depositMonths, serviceCharge, listingType } = property;
  const sale = isForSale(property);
  const rows = [
    propertyCategory && { icon: Layers, label: "Category", value: propertyCategory },
    houseType && { icon: Home, label: "Type", value: houseType },
    condition && { icon: Sparkles, label: "Condition", value: condition },
    !sale && availableFrom && { icon: CalendarDays, label: "Available from", value: formatDate(availableFrom) },
    !sale && { icon: Wallet, label: "Deposit", value: depositMonths ? `${depositMonths} month${depositMonths === 1 ? "" : "s"} rent` : "None" },
    !sale && serviceCharge > 0 && { icon: Receipt, label: "Service charge", value: `${formatKES(serviceCharge)} a month` },
  ].filter(Boolean);
  return (
    <section className="space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <PropertyStatusBadge property={property} />
        {listingType && <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">{listingType}</span>}
        {property.verifiedLister && <VerificationBadge className="py-1" />}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">{title || "Untitled property"}</h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            {[estate, county && `${county} County`].filter(Boolean).join(", ") || "Location not given"}
          </p>
        </div>
        <PropertyPrice property={property} size="lg" className="lg:hidden" />
      </div>
      <PropertySpecifications property={property} variant="tiles" />
      {rows.length > 0 && (
        <div>
          <h2 className="mb-1 text-[15px] font-semibold text-foreground">Overview</h2>
          <dl className="grid divide-y divide-border sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
            {rows.map((r) => (
              <Row key={r.label} {...r} />
            ))}
          </dl>
        </div>
      )}
    </section>
  );
};
PropertyOverview.propTypes = { property: PropTypes.object.isRequired };

export default PropertyOverview;
