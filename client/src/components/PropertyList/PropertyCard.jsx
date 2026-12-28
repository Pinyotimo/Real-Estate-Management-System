import { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { ArrowUpRight, Bath, BadgeCheck, BedDouble, Camera, Heart, Home, MapPin, Ruler, Wallet } from "lucide-react";

import { Card } from "@/components/ui/card";
import PropertyArt from "@/components/property/PropertyArt";
import { useFavourites } from "@/context/FavouritesContext";
import { formatKES } from "@/lib/format";
import { bedroomLabel, isForSale, moveInCost, statusOf } from "@/components/property/status";
import { cn } from "@/lib/utils";

const Spec = ({ icon: Icon, children, title }) => (
  <span title={title} className="inline-flex items-center gap-1.5 rounded-lg bg-muted/70 px-2 py-1 text-[11.5px] font-medium text-foreground/80">
    <Icon className="h-3.5 w-3.5 text-primary" />
    {children}
  </span>
);
Spec.propTypes = { icon: PropTypes.elementType.isRequired, children: PropTypes.node, title: PropTypes.string };

const PropertyCard = ({ property, onSave, isSaved, compact = false }) => {
  const { isFavourite, toggleFavourite } = useFavourites();
  const [imgFailed, setImgFailed] = useState(false);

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
    user: lister,
  } = property || {};

  const propertyId = _id || id;
  const saved = isSaved !== undefined ? isSaved : isFavourite(propertyId);
  const imageUrl = !imgFailed ? images?.[0] || null : null;
  const locationText = [estate, county].filter(Boolean).join(", ") || location || "Location not set";
  const status = statusOf(property);
  const sale = isForSale(property);
  const bedsRaw = bedroomLabel(bedrooms, houseType);
  const beds = bedsRaw && bedsRaw !== houseType ? bedsRaw : null;
  const moveIn = moveInCost(property);
  const photoCount = images?.length || 0;

  const handleSaveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(property);
    if (onSave) onSave(property);
  };

  return (
    <Card className="group relative flex h-full flex-col gap-0 overflow-hidden rounded-3xl border-border/70 bg-card/90 p-0 shadow-sm ring-1 ring-black/[0.02] backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10">
      <Link to={`/properties/${propertyId}`} className="flex h-full flex-col rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {/* Picture */}
        <div className={cn("relative w-full overflow-hidden", compact ? "aspect-[16/10]" : "aspect-[4/3]")}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <PropertyArt seed={String(propertyId)} houseType={houseType} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent via-45% to-black/10" />

          <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-slate-100">
              <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
              {status.label}
            </span>
            {sale && <span className="rounded-full bg-amber-400/95 px-2.5 py-1 text-[11px] font-bold text-amber-950 shadow-sm">For sale</span>}
          </div>

          <div className="absolute inset-x-3 bottom-3 z-10 flex items-end justify-between gap-2">
            <div className="min-w-0 text-white drop-shadow">
              <p className="flex items-baseline gap-1 leading-none">
                <span className="text-xl font-extrabold tracking-tight sm:text-2xl">{formatKES(price)}</span>
                {!sale && <span className="text-xs font-medium text-white/80">/mo</span>}
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {photoCount > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  <Camera className="h-3 w-3" /> {photoCount}
                </span>
              )}
              {property.verifiedLister && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2 py-1 text-[11px] font-semibold text-white shadow-sm" title="Lister checked by Oasis">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Details */}
        <div className={cn("flex flex-1 flex-col gap-3", compact ? "p-3.5" : "p-4 sm:p-5")}>
          <div className="min-w-0 space-y-1">
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">{title}</h3>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/80" />
              <span className="truncate">{locationText}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {houseType && <Spec icon={Home}>{houseType}</Spec>}
            {beds && <Spec icon={BedDouble}>{beds}</Spec>}
            {bathrooms > 0 && <Spec icon={Bath} title="Bathrooms">{bathrooms} bath{bathrooms === 1 ? "" : "s"}</Spec>}
            {squareMeters > 0 && !compact && <Spec icon={Ruler}>{squareMeters} m²</Spec>}
          </div>

          {!compact && (
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-border pt-3">
              {!sale && moveIn > 0 ? (
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">To move in</p>
                  <p className="flex items-center gap-1 text-sm font-semibold text-foreground">
                    <Wallet className="h-3.5 w-3.5 text-primary" /> {formatKES(moveIn)}
                    <span className="truncate text-[11px] font-normal text-muted-foreground">
                      · {depositMonths === 0 ? "no deposit" : `${depositMonths ?? 1} mo deposit`}
                    </span>
                  </p>
                </div>
              ) : (
                <p className="truncate text-xs text-muted-foreground">{lister?.name ? `Listed by ${lister.name}` : "Oasis listing"}</p>
              )}
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                View <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          )}
        </div>
      </Link>

      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={handleSaveClick}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
        title={saved ? "Saved" : "Save home"}
        className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur transition-colors hover:bg-white dark:bg-slate-900/80 dark:text-slate-100"
      >
        <Heart className={cn("h-4 w-4 transition-colors", saved ? "fill-rose-500 text-rose-500" : "")} />
      </motion.button>
    </Card>
  );
};

PropertyCard.propTypes = {
  property: PropTypes.object.isRequired,
  onSave: PropTypes.func,
  isSaved: PropTypes.bool,
  compact: PropTypes.bool,
};

export default PropertyCard;
