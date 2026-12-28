import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel, { MetricSwitch } from "./ChartPanel";
import ChartTooltip from "./ChartTooltip";
import { AXIS, C, GRID, STATUS, kesShort } from "./chartTheme";

const METRICS = [
  { value: "income", label: "Income", money: true },
  { value: "price", label: "Rent", money: true },
  { value: "demand", label: "Interest", money: false },
];

const short = (s, n = 26) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Horizontal bars comparing properties: rent collected, asking rent, or viewings + enquiries. */
const PropertyPerformanceChart = ({ properties, rangeText, className }) => {
  const [metric, setMetric] = useState("income");
  const [area, setArea] = useState("all");
  const areas = useMemo(() => [...new Set(properties.map((p) => p.area))].sort(), [properties]);
  const m = METRICS.find((x) => x.value === metric);
  const rows = useMemo(() => {
    const list = properties
      .filter((p) => area === "all" || p.area === area)
      .filter((p) => (metric === "price" ? !/sale/i.test(p.listingType) : true))
      .map((p) => ({ ...p, value: metric === "demand" ? p.viewings + p.enquiries : p[metric], name: p.title.split(",")[0] }))
      .filter((p) => p.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    return list;
  }, [properties, metric, area]);
  const subtitle =
    metric === "income" ? `Confirmed rent per property · ${rangeText}` :
    metric === "price" ? "Asking rent per month, rentals only · colour shows status" :
    `Viewing requests and enquiries · ${rangeText}`;
  return (
    <ChartPanel
      title="Property performance"
      subtitle={subtitle}
      className={className}
      actions={
        <>
          {areas.length > 1 && (
            <select
              aria-label="Neighbourhood"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="h-8 rounded-lg border border-border bg-card px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          )}
          <MetricSwitch label="Compare by" value={metric} onChange={setMetric} options={METRICS} />
        </>
      }
      empty={rows.length === 0}
      emptyTitle={metric === "demand" ? "No viewings or enquiries in this period" : metric === "income" ? "No rent collected in this period" : "No rentals to compare"}
      emptyBody={metric === "income" ? "Rent shows here once a payment is confirmed." : undefined}
    >
      {metric === "price" && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Status colours">
          {Object.entries(STATUS).map(([k, s]) => (
            <li key={k} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div className="w-full" style={{ height: Math.max(140, rows.length * 38 + 24) }}>
        <ResponsiveContainer>
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barCategoryGap={8}>
            <CartesianGrid {...GRID} vertical horizontal={false} />
            <XAxis type="number" {...AXIS} tickFormatter={m.money ? kesShort : (v) => v} allowDecimals={false} />
            <YAxis type="category" dataKey="name" {...AXIS} width={150} tickFormatter={(s) => short(s, 22)} interval={0} />
            <Tooltip
              content={<ChartTooltip money={m.money} unit={m.money ? undefined : "requests"} labelFormat={(_, p) => p?.[0]?.payload?.title} footer={(p) => `${p?.[0]?.payload?.area} · ${STATUS[p?.[0]?.payload?.status]?.label}`} />}
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            />
            <Bar dataKey="value" name={m.label === "Rent" ? "Asking rent" : m.label === "Interest" ? "Viewings and enquiries" : "Rent collected"} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
              {rows.map((r) => (
                <Cell key={r.id} fill={metric === "price" ? STATUS[r.status].color : C.teal} />
              ))}
              <LabelList dataKey="value" position="right" formatter={m.money ? kesShort : (v) => v} fill="var(--muted-foreground)" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
};
PropertyPerformanceChart.propTypes = { properties: PropTypes.array.isRequired, rangeText: PropTypes.string, className: PropTypes.string };

export default PropertyPerformanceChart;
