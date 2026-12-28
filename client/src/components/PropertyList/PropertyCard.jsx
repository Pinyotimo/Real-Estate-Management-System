import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { Bath, BadgeCheck, BedDouble, Heart, ImageOff, MapPin, Ruler, ShieldCheck } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFavourites } from "@/context/FavouritesContext";
import { formatKES } from "@/lib/format";
import { bedroomLabel, isForSale, statusOf } from "@/components/property/status";
import { cn } from "@/lib/utils";

const PropertyCard = ({ property, onSave, isSaved, compact = false }) => {
  const { isFavourite, toggleFavourite } = useFavourites();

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
  const imageUrl = images?.[0] || null;
  const locationText = [estate, county].filter(Boolean).join(", ") || location || "Location not set";
  const status = statusOf(property);
  const sale = isForSale(property);
  const bedsRaw = bedroomLabel(bedrooms, houseType);
  const beds = bedsRaw && bedsRaw !== houseType ? bedsRaw : null;

  const handleSaveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(property);
    if (onSave) onSave(property);
  };

  return (
    <Card className="card-surface card-hover group relative flex h-full flex-col overflow-hidden rounded-2xl p-0 gap-0">
      <Link
        to={`/properties/${propertyId}`}
        className="flex h-full flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
      >
        <div className={cn("card-media relative w-full overflow-hidden bg-muted", compact ? "aspect-[16/10]" : "aspect-[4/3]")}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : null}
          <div className="absolute inset-0 -z-0 flex items-center justify-center text-muted-foreground/40">
            {!imageUrl && <ImageOff className="h-10 w-10" strokeWidth={1.5} />}
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent" />

          <span className={cn("card-chip absolute left-3 top-3 z-10", status.text)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
            {status.label}
          </span>
          <div className="absolute bottom-3 left-3 z-10 flex gap-1.5">
            {sale && <span className="card-chip text-foreground">For sale</span>}
            {property.verifiedLister && (
              <span className="card-chip text-emerald-700 dark:text-emerald-300" title="Lister checked by Oasis">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
          <div className="min-w-0 space-y-1">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold tracking-tight text-foreground">{formatKES(price)}</span>
              {!sale && <span className="text-xs text-muted-foreground">/ month</span>}
            </div>
            <h3 className="line-clamp-1 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
              {title}
            </h3>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{locationText}</span>
            </p>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
            {houseType && (
              <Badge variant="outline" className="h-5 rounded-md px-1.5 text-[11px] font-medium">
                {houseType}
              </Badge>
            )}
            {beds && (
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5" /> {beds}
              </span>
            )}
            {bathrooms > 0 && (
              <span className="inline-flex items-center gap-1">
                <Bath className="h-3.5 w-3.5" /> {bathrooms}
              </span>
            )}
            {squareMeters > 0 && !compact && (
              <span className="inline-flex items-center gap-1">
                <Ruler className="h-3.5 w-3.5" /> {squareMeters} m²
              </span>
            )}
            {!sale && depositMonths !== undefined && !compact && (
              <span className="inline-flex items-center gap-1" title="Deposit">
                <ShieldCheck className="h-3.5 w-3.5" />
                {depositMonths === 0 ? "No deposit" : `${depositMonths} mo deposit`}
              </span>
            )}
          </div>
        </div>
      </Link>

      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={handleSaveClick}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
        title={saved ? "Saved" : "Save home"}
        className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/85 text-foreground shadow-xs backdrop-blur-md transition-colors hover:bg-background"
      >
        <Heart className={cn("h-4 w-4 transition-colors", saved ? "fill-rose-500 text-rose-500" : "text-muted-foreground")} />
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
