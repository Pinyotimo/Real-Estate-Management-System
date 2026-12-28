import PropTypes from "prop-types";
import { kes } from "./chartTheme";

/** Tooltip shared by every chart. Values stay in text colours; a dot carries identity. */
const ChartTooltip = ({ active, payload, label, money = true, labelFormat, unit, footer }) => {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined && !p.hide);
  return (
    <div className="min-w-40 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-xl">
      {label !== undefined && label !== "" && (
        <p className="mb-1.5 font-semibold text-foreground">{labelFormat ? labelFormat(label, payload) : label}</p>
      )}
      <ul className="space-y-1">
        {rows.map((p) => (
          <li key={p.dataKey || p.name} className="flex items-center gap-2 text-muted-foreground">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.color || p.payload?.fill }} />
            <span className="mr-3">{p.name}</span>
            <span className="ml-auto font-semibold tabular-nums text-foreground">
              {money ? kes(p.value) : `${Number(p.value).toLocaleString("en-KE")}${unit ? ` ${unit}` : ""}`}
            </span>
          </li>
        ))}
      </ul>
      {footer && <p className="mt-1.5 border-t border-border pt-1.5 text-muted-foreground">{footer(payload)}</p>}
    </div>
  );
};
ChartTooltip.propTypes = {
  active: PropTypes.bool,
  payload: PropTypes.array,
  label: PropTypes.any,
  money: PropTypes.bool,
  labelFormat: PropTypes.func,
  unit: PropTypes.string,
  footer: PropTypes.func,
};

export default ChartTooltip;
