import PropTypes from "prop-types";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "./ChartPanel";
import ChartLegend from "./ChartLegend";
import ChartTooltip from "./ChartTooltip";
import useHiddenSeries from "./useHiddenSeries";
import { AXIS, C, GRID, kes, kesShort, periodLabel } from "./chartTheme";

/**
 * Per period: rent confirmed, payments waiting for confirmation, and rent that
 * fell due in that period and is still unpaid today. Stacked, so the bar height
 * is everything that came in or should have.
 */
const PaymentCollectionChart = ({ series, bucket, className }) => {
  const [hidden, toggle] = useHiddenSeries();
  const items = [
    { key: "collected", label: "Collected", color: C.teal },
    { key: "pending", label: "Awaiting confirmation", color: C.amber },
    { key: "overdue", label: "Overdue", color: C.red },
  ];
  const empty = series.every((s) => !s.collected && !s.pending && !s.overdue);
  const totals = series.reduce((a, s) => ({ c: a.c + s.collected, p: a.p + s.pending, o: a.o + s.overdue }), { c: 0, p: 0, o: 0 });
  const show = (k) => !hidden.has(k);
  const top = ["overdue", "pending", "collected"].find(show);
  const radius = (k) => (k === top ? [4, 4, 0, 0] : [0, 0, 0, 0]);
  return (
    <ChartPanel
      title="Payments and collections"
      subtitle={`${kes(totals.c)} collected · ${kes(totals.p)} awaiting · ${kes(totals.o)} overdue`}
      legend={<ChartLegend items={items} hidden={hidden} onToggle={toggle} />}
      className={className}
      empty={empty}
      emptyBody="No rent was due or paid in this period."
    >
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer>
          <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="period" {...AXIS} tickFormatter={(k) => periodLabel(k, bucket)} minTickGap={12} />
            <YAxis {...AXIS} tickFormatter={kesShort} width={44} />
            <Tooltip content={<ChartTooltip labelFormat={(k) => periodLabel(k, bucket, true)} />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
            {show("collected") && <Bar dataKey="collected" name="Collected" stackId="pay" fill={C.teal} radius={radius("collected")} stroke={C.surface} strokeWidth={1} maxBarSize={36} isAnimationActive={false} />}
            {show("pending") && <Bar dataKey="pending" name="Awaiting confirmation" stackId="pay" fill={C.amber} radius={radius("pending")} stroke={C.surface} strokeWidth={1} maxBarSize={36} isAnimationActive={false} />}
            {show("overdue") && <Bar dataKey="overdue" name="Overdue" stackId="pay" fill={C.red} radius={radius("overdue")} stroke={C.surface} strokeWidth={1} maxBarSize={36} isAnimationActive={false} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
};
PaymentCollectionChart.propTypes = { series: PropTypes.array.isRequired, bucket: PropTypes.string, className: PropTypes.string };

export default PaymentCollectionChart;
