import { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { Bath, BadgeCheck, BedDouble, ChevronLeft, ChevronRight, Heart, MapPin, Ruler } from "lucide-react";

import PropertyArt from "@/components/property/PropertyArt";
import { useFavourites } from "@/context/FavouritesContext";
import { formatKES } from "@/lib/format";
import { bedroomLabel, isForSale, moveInCost, statusOf } from "@/components/property/status";
import { cn } from "@/lib/utils";

/* One spec in the "4 beds · 2 baths · 120 m²" line under the price. */
const Spec = ({ icon: Icon, children, label }) => (
  <span className="inline-flex items-center gap-1" title={label}>
    <Icon className="h-3.5 w-3.5 text-muted-foreground/80" aria-hidden="true" />
    <span className="font-semibold text-foreground">{children}</span>
  </span>
);
Spec.propTypes = { icon: PropTypes.elementType.isRequired, children: PropTypes.node, label: PropTypes.string };

const MAX_DOTS = 5;

const PropertyCard = ({ property, onSave, isSaved, compact = false }) => {
  const { isFavourite, toggleFavourite } = useFavourites();
  const [failed, setFailed] = useState({});
  const [photo, setPhoto] = useState(0);

  const {
    _id,
    id,
    title = "Untitled property",
    price = 0,
    images = [],
    estate,
    county,
    location,
    houseType,
    bedrooms,
    bathrooms,
    squareMeters,
    depositMonths,
  } = property || {};

  const propertyId = _id || id;
  const saved = isSaved !== undefined ? isSaved : isFavourite(propertyId);
  const photos = (images || []).filter(Boolean);
  const current = photos[photo];
  const showPhoto = current && !failed[photo];
  const locationText = [estate, county].filter(Boolean).join(", ") || location || "Location not set";
  const status = statusOf(property);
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

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="group relative h-full rounded-3xl bg-card/90 p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_-6px_rgb(0_0_0/0.08)] ring-1 ring-border/60 backdrop-blur transition-shadow duration-300 hover:shadow-[0_2px_4px_rgb(0_0_0/0.04),0_16px_36px_-12px_color-mix(in_oklch,var(--primary)_35%,transparent)] hover:ring-primary/25"
    >
      <Link
        to={`/properties/${propertyId}`}
        className="flex h-full flex-col rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Photo */}
        <div className={cn("relative w-full overflow-hidden rounded-2xl bg-muted", compact ? "aspect-[16/10]" : "aspect-[4/3]")}>
          {showPhoto ? (
            <img
              key={current}
              src={current}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              onError={() => setFailed((f) => ({ ...f, [photo]: true }))}
            />
          ) : (
            <PropertyArt seed={String(propertyId)} houseType={houseType} className="h-full w-full" />
          )}

          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-900/85 dark:text-slate-100">
            <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
            {sale ? "For sale" : status.label}
          </span>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => step(e, -1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => step(e, 1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1" aria-hidden="true">
                {photos.slice(0, MAX_DOTS).map((src, i) => (
                  <span
                    key={src + i}
                    className={cn(
                      "h-1.5 rounded-full bg-white shadow transition-all",
                      i === Math.min(photo, MAX_DOTS - 1) ? "w-3.5 opacity-100" : "w-1.5 opacity-60"
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Details */}
        <div className={cn("flex flex-1 flex-col", compact ? "px-1.5 pt-3 pb-1.5" : "px-2.5 pt-4 pb-3")}>
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-baseline gap-1 leading-none">
              <span className={cn("font-extrabold tracking-tight text-foreground", compact ? "text-base" : "text-xl")}>
                {formatKES(price)}
              </span>
              {!sale && <span className="text-sm font-medium text-muted-foreground">/month</span>}
            </p>
            {property.verifiedLister && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                title="Lister checked by Oasis"
              >
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </div>

          {(beds || bathrooms > 0 || squareMeters > 0) && (
            <p className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-muted-foreground", compact ? "mt-2 text-xs" : "mt-3.5 text-sm")}>
              {beds && <Spec icon={BedDouble} label="Bedrooms">{beds}</Spec>}
              {bathrooms > 0 && (
                <Spec icon={Bath} label="Bathrooms">
                  {bathrooms} bath{bathrooms === 1 ? "" : "s"}
                </Spec>
              )}
              {squareMeters > 0 && <Spec icon={Ruler} label="Floor area">{squareMeters} m²</Spec>}
            </p>
          )}

          <h3 className={cn("line-clamp-2 font-semibold leading-snug text-foreground transition-colors group-hover:text-primary", compact ? "mt-2 text-sm" : "mt-3.5 text-base")}>
            {title}
          </h3>
          <p className={cn("flex items-center gap-1.5 text-muted-foreground", compact ? "mt-1 text-xs" : "mt-1.5 text-sm")}>
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {houseType && houseType !== beds ? `${houseType} · ` : ""}
              {locationText}
            </span>
          </p>

          {!compact && !sale && moveIn > 0 && (
            <div className="mt-auto pt-4">
              <p className="border-t border-border/70 pt-3 text-[13px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground/80">{formatKES(moveIn)}</span> to move in
                {deposit > 0 ? `, with ${deposit} month${deposit === 1 ? "" : "s"} deposit` : ", no deposit"}
              </p>
            </div>
          )}
        </div>
      </Link>

      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={handleSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
        title={saved ? "Saved" : "Save home"}
        className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm transition-transform hover:scale-105 dark:bg-slate-900/85 dark:text-slate-100"
      >
        <Heart className={cn("h-4 w-4 transition-colors", saved ? "fill-rose-500 text-rose-500" : "")} />
      </motion.button>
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
