import { useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { formatKES } from "@/lib/format";
import { isForSale } from "@/components/property/status";

import { ArrowRight } from "lucide-react";
// Price-tag markers drawn with HTML, so no image assets are needed.
const priceIcon = (property, active) =>
  L.divIcon({
    className: "",
    html: `<span class="oasis-pin${active ? " oasis-pin--active" : ""}${property.status === "occupied" ? " oasis-pin--let" : ""}">${formatKES(property.price, { compact: true }).replace("KES ", "")}</span>`,
    iconSize: null,
    iconAnchor: [28, 30],
  });

// Fit to where most homes are: one listing in Mombasa shouldn't shrink Nairobi to a dot.
// Homes far from the middle (over ~120 km) stay on the map, just outside the first view.
const mainCluster = (points) => {
  if (points.length < 4) return points;
  const mid = (arr) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];
  const lat = mid(points.map((p) => p[0]));
  const lng = mid(points.map((p) => p[1]));
  const near = points.filter((p) => Math.abs(p[0] - lat) < 1.1 && Math.abs(p[1] - lng) < 1.1);
  return near.length >= points.length / 2 ? near : points;
};

const FitBounds = ({ points: all }) => {
  const map = useMap();
  const points = useMemo(() => mainCluster(all), [all]);
  useEffect(() => {
    if (!points.length) return undefined;
    const fit = () => {
      map.invalidateSize();
      if (points.length === 1) map.setView(points[0], 14);
      else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
    };
    fit();
    // The map can mount before its box has a size (lazy load, sheets, tabs), so fit again once it does.
    const el = map.getContainer();
    let last = el.clientWidth * el.clientHeight;
    const ro = new ResizeObserver(() => {
      const area = el.clientWidth * el.clientHeight;
      if (area && area !== last) {
        last = area;
        fit();
      }
    });
    ro.observe(el);
    const t = setTimeout(fit, 300);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [map, points]);
  return null;
};
FitBounds.propTypes = { points: PropTypes.array.isRequired };

/**
 * properties: listings with geo { lat, lng, approximate }.
 * single: true for one home's page (shows an area circle when approximate).
 */
const MapView = ({ properties = [], single = false, activeId, onSelect, className = "h-[60vh]" }) => {
  const located = useMemo(() => properties.filter((p) => p.geo?.lat && p.geo?.lng), [properties]);
  const points = useMemo(() => located.map((p) => [p.geo.lat, p.geo.lng]), [located]);
  const center = points[0] || [-1.2864, 36.8172];

  if (!located.length) {
    return (
      <div className={`flex items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 text-sm text-muted-foreground ${className}`}>
        No map position for {single ? "this home" : "these homes"} yet.
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl border border-border ${className}`}>
      <MapContainer center={center} zoom={13} scrollWheelZoom={!single} className="h-full w-full" attributionControl>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />
        {located.map((p) =>
          single && p.geo.approximate ? (
            <Circle
              key={p._id}
              center={[p.geo.lat, p.geo.lng]}
              radius={450}
              pathOptions={{ color: "var(--primary)", fillColor: "var(--primary)", fillOpacity: 0.18, weight: 2 }}
            />
          ) : (
            <Marker
              key={p._id}
              position={[p.geo.lat, p.geo.lng]}
              icon={priceIcon(p, p._id === activeId)}
              eventHandlers={{ click: () => onSelect?.(p) }}
            >
              {!single && (
                <Popup>
                  <div className="min-w-44 space-y-1">
                    <p className="font-semibold">{p.title}</p>
                    <p className="text-xs">
                      {formatKES(p.price)}
                      {isForSale(p) ? "" : " / month"}
                    </p>
                    <Link to={`/properties/${p._id}`} className="inline-flex items-center gap-1 text-xs font-semibold">
                      View home <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </Popup>
              )}
            </Marker>
          )
        )}
      </MapContainer>
    </div>
  );
};

MapView.propTypes = {
  properties: PropTypes.array,
  single: PropTypes.bool,
  activeId: PropTypes.string,
  onSelect: PropTypes.func,
  className: PropTypes.string,
};

export default MapView;
