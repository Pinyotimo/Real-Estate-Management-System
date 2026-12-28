import PropTypes from "prop-types";
import { cn } from "@/lib/utils";
import { isForSale, statusOf } from "./status";

/** Availability chip. `overlay` is the solid version that sits on a photo. */
const PropertyStatusBadge = ({ property, overlay = false, className }) => {
  const status = statusOf(property);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        overlay ? "bg-white/95 text-slate-800 shadow-sm dark:bg-background/85 dark:text-slate-100" : cn("bg-muted", status.text),
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} aria-hidden />
      {isForSale(property) ? "For sale" : status.label}
    </span>
  );
};
PropertyStatusBadge.propTypes = { property: PropTypes.object.isRequired, overlay: PropTypes.bool, className: PropTypes.string };

export default PropertyStatusBadge;
