import PropTypes from "prop-types";
import { cn } from "@/lib/utils";

/**
 * Legend that doubles as a series toggle. Pass `hidden` (a Set of keys) and
 * `onToggle` to make it interactive; leave them out for a plain legend.
 */
const ChartLegend = ({ items, hidden, onToggle, className }) => (
  <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-xs", className)} aria-label="Legend">
    {items.map((it) => {
      const off = hidden?.has(it.key);
      const swatch = (
        <span
          className={cn("shrink-0", it.dashed ? "h-0 w-4 border-t-2 border-dashed" : "h-2.5 w-2.5 rounded-sm")}
          style={it.dashed ? { borderColor: it.color } : { background: it.color }}
        />
      );
      return (
        <li key={it.key}>
          {onToggle ? (
            <button
              type="button"
              onClick={() => onToggle(it.key)}
              aria-pressed={!off}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                off && "opacity-45 line-through"
              )}
            >
              {swatch}
              {it.label}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              {swatch}
              {it.label}
            </span>
          )}
        </li>
      );
    })}
  </ul>
);
ChartLegend.propTypes = {
  items: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string, color: PropTypes.string, dashed: PropTypes.bool })).isRequired,
  hidden: PropTypes.instanceOf(Set),
  onToggle: PropTypes.func,
  className: PropTypes.string,
};

export default ChartLegend;
