import { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Heart, MapPin } from "lucide-react";

import PropertyStatusBadge from "@/components/property/PropertyStatusBadge";
import PropertySpecifications from "@/components/property/PropertySpecifications";
import PropertyPrice from "@/components/property/PropertyPrice";
import VerificationBadge from "@/components/property/VerificationBadge";
import PropertyArt from "@/components/property/PropertyArt";
import { useFavourites } from "@/context/FavouritesContext";
import { formatKES } from "@/lib/format";
import { bedroomLabel, isForSale, moveInCost } from "@/components/property/status";
import { cn } from "@/lib/utils";

const MAX_DOTS = 5;

const PropertyCard = ({ property, onSave, isSaved, compact = false }) => {
  const { isFavourite, toggleFavourite } = useFavourites();
  const [failed, setFailed] = useState({});
  const [photo, setPhoto] = useState(0);

  const {
    _id,
    id,
    title = "Untitled property",
    images = [],
    estate,
    county,
    location,
    houseType,
    bedrooms,
    depositMonths,
  } = property || {};

  const propertyId = _id || id;
  const saved = isSaved !== undefined ? isSaved : isFavourite(propertyId);
  const photos = (images || []).filter(Boolean);
  const current = photos[photo];
  const showPhoto = current && !failed[photo];
  const locationText = [estate, county].filter(Boolean).join(", ") || location || "Location not set";
  const sale = isForSale(property);
  const beds = bedroomLabel(bedrooms, houseType);
  const moveIn = moveInCost(property);
  const deposit = depositMonths ?? 1;

  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleSave = (e) => {
    stop(e);
    toggleFavourite(property);
    if (onSave) onSave(property);
  };
  const step = (e, dir) => {
    stop(e);
    setPhoto((p) => (p + dir + photos.length) % photos.length);
  };

  const serviceCharge = Number(property?.serviceCharge) || 0;
  const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card";
  const arrowBtn =
    "absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/70 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:opacity-0 sm:group-hover:opacity-100";

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[border-color,box-shadow] duration-300 hover:border-primary/60 hover:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] dark:border-[#2A3944] dark:bg-[#151E27] dark:hover:border-[#55C9B8]/70"
    >
      {/* Photo */}
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-muted dark:bg-[#202D36]">
        <Link to={`/properties/${propertyId}`} aria-label={`View ${title}`} className={cn("block h-full w-full", focusRing, "focus-visible:ring-inset")}>
          {showPhoto ? (
            <img
              key={current}
              src={current}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
              onError={() => setFailed((f) => ({ ...f, [photo]: true }))}
            />
          ) : (
            <PropertyArt seed={String(propertyId)} houseType={houseType} className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" aria-hidden="true" />
        </Link>

        <PropertyStatusBadge property={property} overlay className="pointer-events-none absolute left-3 top-3 z-10" />

        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          onClick={handleSave}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
          title={saved ? "Saved" : "Save home"}
          className={cn(
            "absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            saved && "bg-white/95 hover:bg-white"
          )}
        >
          <Heart className={cn("h-[18px] w-[18px] transition-all", saved ? "scale-110 fill-rose-500 text-rose-500" : "")} />
        </motion.button>

        {photos.length > 1 && (
          <>
            <button type="button" onClick={(e) => step(e, -1)} aria-label="Previous photo" className={cn(arrowBtn, "left-2")}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={(e) => step(e, 1)} aria-label="Next photo" className={cn(arrowBtn, "right-2")}>
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center gap-1.5" aria-hidden="true">
              {photos.slice(0, MAX_DOTS).map((src, i) => (
                <span
                  key={src + i}
                  className={cn(
                    "h-1.5 rounded-full bg-white shadow-sm transition-all",
                    i === Math.min(photo, MAX_DOTS - 1) ? "w-4 opacity-100" : "w-1.5 opacity-60"
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Details */}
      <div className={cn("flex flex-1 flex-col", compact ? "gap-2 p-3.5" : "gap-3 p-5")}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <PropertyPrice property={property} size={compact ? "md" : "lg"} className="[&>span:first-child]:font-extrabold [&>span:first-child]:dark:text-[#F4F7FA] [&>span:last-child]:dark:text-[#AAB5C0]" />
          {property.verifiedLister && <VerificationBadge className="dark:bg-[#55C9B8]/15 dark:text-[#55C9B8]" />}
        </div>

        <div className="min-w-0">
          <h3 className={cn("line-clamp-2 font-semibold leading-snug text-foreground dark:text-[#F4F7FA]", compact ? "text-sm" : "text-base")}>
            <Link to={`/properties/${propertyId}`} className={cn("rounded-sm transition-colors hover:text-primary dark:hover:text-[#55C9B8]", focusRing)}>
              {title}
            </Link>
          </h3>
          <p className={cn("mt-1 flex items-center gap-1.5 text-muted-foreground dark:text-[#AAB5C0]", compact ? "text-xs" : "text-sm")}>
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary dark:text-[#55C9B8]" aria-hidden="true" />
            <span className="truncate">
              {houseType && houseType !== beds ? `${houseType} · ` : ""}
              {locationText}
            </span>
          </p>
        </div>

        <PropertySpecifications
          property={property}
          className={cn("gap-x-4 dark:text-[#AAB5C0] [&_span.font-semibold]:dark:text-[#F4F7FA]", compact ? "text-xs" : "text-sm")}
        />

        {!compact && !sale && moveIn > 0 && (
          <div className="mt-auto rounded-2xl bg-muted/70 p-3.5 dark:bg-[#202D36]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-medium text-muted-foreground dark:text-[#AAB5C0]">Move-in cost</span>
              <span className="text-base font-bold tabular-nums text-foreground dark:text-[#F4F7FA]">{formatKES(moveIn)}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground dark:text-[#AAB5C0]">
              First month
              {deposit > 0 ? ` + ${deposit} month${deposit === 1 ? "" : "s"} deposit` : ", no deposit"}
              {serviceCharge > 0 ? ` + ${formatKES(serviceCharge)} service charge` : ""}
            </p>
          </div>
        )}

        {!compact && (
          <Link
            to={`/properties/${propertyId}`}
            className={cn(
              "inline-flex items-center gap-1 self-start rounded-sm text-sm font-semibold text-primary transition-colors hover:underline dark:text-[#55C9B8]",
              sale || moveIn <= 0 ? "mt-auto" : "",
              focusRing
            )}
          >
            View property <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </motion.article>
  );
};

PropertyCard.propTypes = {
  property: PropTypes.object.isRequired,
  onSave: PropTypes.func,
  isSaved: PropTypes.bool,
  compact: PropTypes.bool,
};

export default PropertyCard;
