import PropTypes from "prop-types";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import ChartPanel from "./ChartPanel";
import ChartTooltip from "./ChartTooltip";
import { C, STATUS } from "./chartTheme";

/** Properties by status, occupancy rate in the middle. */
const OccupancyDonutChart = ({ data, rate, className }) => {
  const total = data.reduce((a, d) => a + d.count, 0);
  const rows = data.map((d) => ({ ...d, name: STATUS[d.status].label, fill: STATUS[d.status].color }));
  const shown = rows.filter((r) => r.count > 0);
  return (
    <ChartPanel
      title="Occupancy"
      subtitle={`${total} propert${total === 1 ? "y" : "ies"} · rate leaves out unavailable ones`}
      className={className}
      empty={total === 0}
      emptyTitle="No properties yet"
      emptyBody="Add a listing and its status shows here."
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div className="relative h-44 w-44 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={shown} dataKey="count" nameKey="name" innerRadius="70%" outerRadius="100%" paddingAngle={shown.length > 1 ? 2 : 0} stroke={C.surface} strokeWidth={2} cornerRadius={4} isAnimationActive={false}>
                {shown.map((r) => (
                  <Cell key={r.status} fill={r.fill} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip money={false} unit="properties" />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums text-foreground">{rate === null || rate === undefined ? "—" : `${Math.round(rate)}%`}</span>
            <span className="text-xs text-muted-foreground">occupied</span>
          </div>
        </div>
        <ul className="grid w-full flex-1 gap-2.5 text-sm" aria-label="Properties by status">
          {rows.map((r) => (
            <li key={r.status} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: r.fill }} />
              <span className="text-muted-foreground">{r.name}</span>
              <span className="ml-auto font-semibold tabular-nums text-foreground">{r.count}</span>
              <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{total ? Math.round((r.count / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      </div>
    </ChartPanel>
  );
};
OccupancyDonutChart.propTypes = { data: PropTypes.array.isRequired, rate: PropTypes.number, className: PropTypes.string };

export default OccupancyDonutChart;
