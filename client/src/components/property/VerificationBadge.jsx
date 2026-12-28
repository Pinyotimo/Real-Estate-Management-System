import PropTypes from "prop-types";
import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** "Verified" pill for a lister Oasis has checked. */
const VerificationBadge = ({ className, label = "Verified", title = "Lister checked by Oasis" }) => (
  <span title={title} className={cn("inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-xs font-semibold text-primary", className)}>
    <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
    {label}
  </span>
);
VerificationBadge.propTypes = { className: PropTypes.string, label: PropTypes.string, title: PropTypes.string };

export default VerificationBadge;
