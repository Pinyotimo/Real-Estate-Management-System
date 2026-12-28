import PropTypes from "prop-types";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "./ChartPanel";
import ChartLegend from "./ChartLegend";
import ChartTooltip from "./ChartTooltip";
import useHiddenSeries from "./useHiddenSeries";
import { AXIS, C, GRID, periodLabel } from "./chartTheme";

/** Supply and demand over time: listings added, move-ins, viewing requests and enquiries. */
const ActivityTrendChart = ({ activity, bucket, className }) => {
  const [hidden, toggle] = useHiddenSeries();
  const items = [
    { key: "listings", label: "Listings added", color: C.teal },
    { key: "moveIns", label: "Move-ins", color: C.violet },
    { key: "viewings", label: "Viewing requests", color: C.amber },
  ];
  const empty = activity.every((a) => !a.listings && !a.moveIns && !a.viewings);
  return (
    <ChartPanel
      title="Availability and demand"
      subtitle="New listings and move-ins against viewing requests"
      legend={<ChartLegend items={items} hidden={hidden} onToggle={toggle} />}
      className={className}
      empty={empty}
      emptyBody="Nothing was listed, let or viewed in this period."
    >
      <div className="h-56 w-full">
        <ResponsiveContainer>
          <BarChart data={activity} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={2} barCategoryGap="24%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="period" {...AXIS} tickFormatter={(k) => periodLabel(k, bucket)} minTickGap={12} />
            <YAxis {...AXIS} allowDecimals={false} width={40} />
            <Tooltip content={<ChartTooltip money={false} labelFormat={(k) => periodLabel(k, bucket, true)} />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
            {items.filter((i) => !hidden.has(i.key)).map((i) => (
              <Bar key={i.key} dataKey={i.key} name={i.label} fill={i.color} radius={[4, 4, 0, 0]} maxBarSize={14} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
};
ActivityTrendChart.propTypes = { activity: PropTypes.array.isRequired, bucket: PropTypes.string, className: PropTypes.string };

export default ActivityTrendChart;
