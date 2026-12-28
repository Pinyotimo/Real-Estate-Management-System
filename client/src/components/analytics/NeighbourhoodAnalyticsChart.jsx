import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel, { MetricSwitch } from "./ChartPanel";
import ChartLegend from "./ChartLegend";
import ChartTooltip from "./ChartTooltip";
import useHiddenSeries from "./useHiddenSeries";
import { AXIS, C, GRID, STATUS, kes, kesShort } from "./chartTheme";

const METRICS = [
  { value: "homes", label: "Homes" },
  { value: "rent", label: "Avg rent" },
  { value: "demand", label: "Demand" },
];

/** Neighbourhood view: homes by status, average asking rent, and viewings + enquiries. */
const NeighbourhoodAnalyticsChart = ({ neighbourhoods, rangeText, className }) => {
  const [metric, setMetric] = useState("homes");
  const [hidden, toggle] = useHiddenSeries();
  const known = neighbourhoods.filter((n) => n.area !== "Area not set");
  const rows = useMemo(() => {
    if (metric === "rent") return known.filter((n) => n.avgRent !== null).sort((a, b) => b.avgRent - a.avgRent);
    if (metric === "demand") return known.map((n) => ({ ...n, demand: n.viewings + n.enquiries })).filter((n) => n.demand > 0).sort((a, b) => b.demand - a.demand);
    return known;
  }, [known, metric]);
  const statusItems = ["occupied", "available", "reserved", "unavailable"].map((k) => ({ key: k, label: STATUS[k].label, color: STATUS[k].color }));
  const demandItems = [
    { key: "viewings", label: "Viewing requests", color: C.teal },
    { key: "enquiries", label: "Enquiries", color: C.violet },
  ];
  const height = Math.max(150, rows.length * 38 + 24);
  const subtitle =
    metric === "homes" ? "Properties per area by status" :
    metric === "rent" ? "Average asking rent per month, rentals only" :
    `Viewing requests and enquiries · ${rangeText}`;
  return (
    <ChartPanel
      title="Neighbourhoods"
      subtitle={subtitle}
      className={className}
      actions={<MetricSwitch label="Show" value={metric} onChange={setMetric} options={METRICS} />}
      legend={
        metric === "homes" ? <ChartLegend items={statusItems} hidden={hidden} onToggle={toggle} /> :
        metric === "demand" ? <ChartLegend items={demandItems} hidden={hidden} onToggle={toggle} /> : null
      }
      empty={rows.length === 0}
      emptyTitle={metric === "demand" ? "No viewings or enquiries in this period" : "No neighbourhood data yet"}
      emptyBody={metric === "demand" ? "Try a longer range." : "Listings need an estate or county to show here."}
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer>
          {metric === "rent" ? (
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid {...GRID} vertical horizontal={false} />
              <XAxis type="number" {...AXIS} tickFormatter={kesShort} />
              <YAxis type="category" dataKey="area" {...AXIS} width={104} interval={0} />
              <Tooltip content={<ChartTooltip footer={(p) => `${p?.[0]?.payload?.count} propert${p?.[0]?.payload?.count === 1 ? "y" : "ies"} listed`} />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
              <Bar dataKey="avgRent" name="Average rent" fill={C.teal} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
                <LabelList dataKey="avgRent" position="right" formatter={kesShort} fill="var(--muted-foreground)" fontSize={11} />
              </Bar>
            </BarChart>
          ) : metric === "demand" ? (
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid {...GRID} vertical horizontal={false} />
              <XAxis type="number" {...AXIS} allowDecimals={false} />
              <YAxis type="category" dataKey="area" {...AXIS} width={104} interval={0} />
              <Tooltip content={<ChartTooltip money={false} />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
              {!hidden.has("viewings") && <Bar dataKey="viewings" name="Viewing requests" stackId="d" fill={C.teal} stroke={C.surface} strokeWidth={1} maxBarSize={22} isAnimationActive={false} />}
              {!hidden.has("enquiries") && <Bar dataKey="enquiries" name="Enquiries" stackId="d" fill={C.violet} stroke={C.surface} strokeWidth={1} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />}
            </BarChart>
          ) : (
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid {...GRID} vertical horizontal={false} />
              <XAxis type="number" {...AXIS} allowDecimals={false} />
              <YAxis type="category" dataKey="area" {...AXIS} width={104} interval={0} />
              <Tooltip
                content={<ChartTooltip money={false} unit="" footer={(p) => { const r = p?.[0]?.payload; return r?.avgRent ? `Average rent ${kes(r.avgRent)}` : "No rentals listed"; }} />}
                cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              />
              {statusItems.filter((s) => !hidden.has(s.key)).map((s, i, arr) => (
                <Bar key={s.key} dataKey={s.key} name={s.label} stackId="h" fill={s.color} stroke={C.surface} strokeWidth={1} radius={i === arr.length - 1 ? [0, 4, 4, 0] : 0} maxBarSize={22} isAnimationActive={false} />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
};
NeighbourhoodAnalyticsChart.propTypes = { neighbourhoods: PropTypes.array.isRequired, rangeText: PropTypes.string, className: PropTypes.string };

export default NeighbourhoodAnalyticsChart;
