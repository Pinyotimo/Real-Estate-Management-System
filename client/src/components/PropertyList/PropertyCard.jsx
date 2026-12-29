import { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Heart, MapPin } from "lucide-react";

import PropertyStatusBadge from "@/components/property/PropertyStatusBadge";
import PropertySpecifications from "@/components/property/PropertySpecifications";
import PropertyPrice from "@/components/property/PropertyPrice";
import VerificationBadge from "@/components/property/VerificationBadge";
import PropertyArt from "@/components/property/PropertyArt";
import { useFavourites } from "@/context/FavouritesContext";
import { formatKES, sizedImage } from "@/lib/format";
import { isForSale, moveInCost } from "@/components/property/status";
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
    depositMonths,
  } = property || {};

  const propertyId = _id || id;
  const saved = isSaved !== undefined ? isSaved : isFavourite(propertyId);
  const photos = (images || []).filter(Boolean);
  const current = photos[photo];
  const showPhoto = current && !failed[photo];
  const sale = isForSale(property);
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
  const status = String(property?.status || "available").toLowerCase();
  const showMoveIn = !compact && !sale && moveIn > 0 && !["occupied", "unavailable"].includes(status);
  const href = `/properties/${propertyId}`;
  const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";
  const arrowBtn =
    "absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur-sm transition hover:bg-background focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100";
  const area = [estate, county].filter(Boolean);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-300 hover:border-foreground/25 hover:shadow-[0_16px_36px_-22px_rgb(21_30_52/0.45)]"
    >
      {/* Photo: landscape, edge to edge */}
      <div className={cn("relative w-full shrink-0 overflow-hidden bg-muted", compact ? "aspect-[16/10]" : "aspect-[29/20]")}>
        <Link to={href} aria-label={`View ${title}`} className={cn("block h-full w-full", focusRing, "focus-visible:ring-inset")}>
          {showPhoto ? (
            <img
              key={current}
              src={sizedImage(current, compact ? 480 : 640)}
              srcSet={`${sizedImage(current, 480)} 480w, ${sizedImage(current, 800)} 800w`}
              sizes={compact ? "380px" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"}
              alt={title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              onError={() => setFailed((f) => ({ ...f, [photo]: true }))}
            />
          ) : (
            <PropertyArt seed={String(propertyId)} houseType={houseType} className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
          )}
        </Link>

        {houseType && (
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-white px-2 py-1 text-xs font-medium text-[#1d1f26] shadow-sm">
            {houseType}
          </span>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          onClick={handleSave}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
          title={saved ? "Saved" : "Save home"}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart className={cn("h-[18px] w-[18px] transition-all", saved ? "scale-110 fill-rose-500 text-rose-500" : "")} aria-hidden="true" />
        </motion.button>

        {photos.length > 1 && (
          <>
            <button type="button" onClick={(e) => step(e, -1)} aria-label="Previous photo" className={cn(arrowBtn, "left-2")}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={(e) => step(e, 1)} aria-label="Next photo" className={cn(arrowBtn, "right-2")}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center gap-1.5" aria-hidden="true">
              {photos.slice(0, MAX_DOTS).map((src, i) => (
                <span
                  key={src + i}
                  className={cn("h-1.5 rounded-full bg-white shadow-sm transition-all", i === Math.min(photo, MAX_DOTS - 1) ? "w-4 opacity-100" : "w-1.5 opacity-60")}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Details: badges, area line, title, price, specs, action */}
      <div className={cn("flex flex-1 flex-col", compact ? "p-3.5" : "px-5 pb-5 pt-4")}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-auto text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {sale ? "For sale" : "For rent"}
          </span>
          <PropertyStatusBadge property={property} className="px-2 py-0.5 text-[11px]" />
          {property.verifiedLister && <VerificationBadge className="text-[11px]" />}
        </div>

        <h3 className={cn("mt-2 line-clamp-1 font-semibold leading-snug text-foreground", compact ? "text-sm" : "text-[17px]")} title={title}>
          <Link to={href} className={cn("rounded-sm transition-colors hover:text-primary", focusRing)}>
            {title}
          </Link>
        </h3>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{area.length ? area.join(", ") : location || "Location not set"}</span>
        </p>

        <PropertyPrice property={property} size={compact ? "sm" : "md"} className={compact ? "mt-2" : "mt-3"} />
        {showMoveIn && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground/85 tabular-nums">{formatKES(moveIn)}</span> to move in
            {deposit > 0 ? ` · ${deposit} month${deposit === 1 ? "" : "s"} deposit` : " · no deposit"}
            {serviceCharge > 0 ? ` · ${formatKES(serviceCharge)} service charge` : ""}
          </p>
        )}

        <div className={cn("mt-auto", compact ? "pt-3" : "pt-4")}>
          <PropertySpecifications
            property={property}
            className={cn("gap-x-5 border-t border-border pt-3.5", compact ? "text-xs" : "text-sm")}
          />
          {!compact && (
            <Link
              to={href}
              className={cn(
                "mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
                focusRing
              )}
            >
              View details
            </Link>
          )}
        </div>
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
