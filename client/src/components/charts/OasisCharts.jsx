import PropTypes from "prop-types";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { formatKES } from "@/lib/format";

/* Colours come from the theme, so charts follow light, dark, Oasis and Graphite. */
export const CHART = {
  primary: "var(--chart-teal)",
  good: "var(--chart-teal)",
  warn: "var(--chart-amber)",
  bad: "var(--chart-red)",
  muted: "var(--muted-foreground)",
  grid: "var(--border)",
};

const compact = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

const TooltipBox = ({ active, payload, label, money = true, labelFormat }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      {label !== undefined && <p className="mb-1 font-semibold text-foreground">{labelFormat ? labelFormat(label) : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          {p.name}: <span className="font-semibold text-foreground tabular-nums">{money ? formatKES(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
};
TooltipBox.propTypes = { active: PropTypes.bool, payload: PropTypes.array, label: PropTypes.any, money: PropTypes.bool, labelFormat: PropTypes.func };

export const ChartCard = ({ title, subtitle, children, className = "", legend }) => (
  <Card className={`gap-3 rounded-2xl p-4 sm:p-5 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {legend && (
        <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: l.color }} /> {l.label}
            </span>
          ))}
        </div>
      )}
    </div>
    {children}
  </Card>
);
ChartCard.propTypes = { title: PropTypes.string, subtitle: PropTypes.string, children: PropTypes.node, className: PropTypes.string, legend: PropTypes.array };

/** Horizontal bars of who owes the most. */
export const ArrearsBars = ({ data }) => (
  <ChartCard title="Arrears by unit" subtitle={data.length ? "Largest balances first" : "Nobody owes rent right now"}>
    {data.length ? (
      <div className="w-full" style={{ height: Math.max(90, data.length * 40 + 20) }}>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={170} tickLine={false} axisLine={false} fontSize={11} stroke={CHART.muted} tickFormatter={(s) => (s.length > 28 ? `${s.slice(0, 27)}…` : s)} />
            <Tooltip content={<TooltipBox />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
            <Bar dataKey="arrears" name="Owed" fill={CHART.bad} radius={[0, 8, 8, 0]} barSize={18} label={{ position: "insideRight", fill: "white", fontSize: 11, formatter: (v) => compact(v) }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    ) : (
      <p className="py-8 text-center text-sm text-muted-foreground">All tenants are up to date.</p>
    )}
  </ChartCard>
);
ArrearsBars.propTypes = { data: PropTypes.array.isRequired };

/** Simple counted bars, e.g. repairs by status. */
export const CountBars = ({ title, subtitle, data }) => (
  <ChartCard title={title} subtitle={subtitle}>
    <div className="h-48 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke={CHART.muted} interval={0} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} stroke={CHART.muted} />
          <Tooltip content={<TooltipBox money={false} />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
          <Bar dataKey="value" name="Count" radius={[8, 8, 0, 0]} barSize={28}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.fill || CHART.primary} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </ChartCard>
);
CountBars.propTypes = { title: PropTypes.string, subtitle: PropTypes.string, data: PropTypes.array.isRequired };
