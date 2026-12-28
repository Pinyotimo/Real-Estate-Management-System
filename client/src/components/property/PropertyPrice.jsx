import PropTypes from "prop-types";
import { cn } from "@/lib/utils";
import { formatKES } from "@/lib/format";
import { isForSale } from "./status";

/** KES price with "/month" for rentals. */
const PropertyPrice = ({ property, size = "md", className }) => (
  <p className={cn("flex items-baseline gap-1 leading-none", className)}>
    <span className={cn("font-extrabold tracking-tight tabular-nums text-foreground", size === "lg" ? "text-2xl sm:text-3xl" : size === "sm" ? "text-base" : "text-xl")}>
      {formatKES(property.price)}
    </span>
    {!isForSale(property) && <span className={cn("font-medium text-muted-foreground", size === "sm" ? "text-xs" : "text-sm")}>/month</span>}
  </p>
);
PropertyPrice.propTypes = { property: PropTypes.object.isRequired, size: PropTypes.oneOf(["sm", "md", "lg"]), className: PropTypes.string };

export default PropertyPrice;
