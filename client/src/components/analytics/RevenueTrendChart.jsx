import PropTypes from "prop-types";
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "./ChartPanel";
import ChartLegend from "./ChartLegend";
import ChartTooltip from "./ChartTooltip";
import useHiddenSeries from "./useHiddenSeries";
import { AXIS, C, GRID, kes, kesShort, periodLabel } from "./chartTheme";

/** Rent collected over time, with rent that fell due and deposits received. */
const RevenueTrendChart = ({ series, bucket, hasCharges, rangeText, className, showDeposits = true }) => {
  const [hidden, toggle] = useHiddenSeries();
  const items = [
    { key: "collected", label: "Rent collected", color: C.teal },
    ...(hasCharges ? [{ key: "expected", label: "Rent due", color: C.neutralStrong, dashed: true }] : []),
    ...(showDeposits ? [{ key: "deposits", label: "Deposits received", color: C.violet }] : []),
  ];
  const total = series.reduce((a, s) => a + s.collected, 0);
  const empty = series.every((s) => !s.collected && !s.expected && !s.deposits);
  return (
    <ChartPanel
      title="Rental revenue"
      subtitle={`${kes(total)} rent collected · ${rangeText}`}
      legend={<ChartLegend items={items} hidden={hidden} onToggle={toggle} />}
      className={className}
      empty={empty}
      emptyBody="No rent was due or paid in this period. Try a longer range."
    >
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer>
          <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revCollected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={C.teal} stopOpacity={0.35} />
                <stop offset="100%" stopColor={C.teal} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="period" {...AXIS} tickFormatter={(k) => periodLabel(k, bucket)} minTickGap={18} />
            <YAxis {...AXIS} tickFormatter={kesShort} width={44} />
            <Tooltip
              content={<ChartTooltip labelFormat={(k) => periodLabel(k, bucket, true)} />}
              cursor={{ stroke: C.axis, strokeDasharray: "3 3" }}
            />
            {!hidden.has("expected") && hasCharges && (
              <Line type="monotone" dataKey="expected" name="Rent due" stroke={C.neutralStrong} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            )}
            {showDeposits && !hidden.has("deposits") && (
              <Line type="monotone" dataKey="deposits" name="Deposits received" stroke={C.violet} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: C.surface, strokeWidth: 2 }} isAnimationActive={false} />
            )}
            {!hidden.has("collected") && (
              <Area type="monotone" dataKey="collected" name="Rent collected" stroke={C.teal} strokeWidth={2} fill="url(#revCollected)" activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }} isAnimationActive={false} />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
};
RevenueTrendChart.propTypes = { series: PropTypes.array.isRequired, bucket: PropTypes.string, hasCharges: PropTypes.bool, rangeText: PropTypes.string, className: PropTypes.string, showDeposits: PropTypes.bool };

export default RevenueTrendChart;
