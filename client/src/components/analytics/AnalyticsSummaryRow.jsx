import PropTypes from "prop-types";
import { AlertTriangle, Building2, Clock3, Landmark, PiggyBank, Wallet } from "lucide-react";
import AnalyticsSummaryCard from "./AnalyticsSummaryCard";
import { kes, rangeLong } from "./chartTheme";

/** The headline figures for the chosen range, all from confirmed data. */
const AnalyticsSummaryRow = ({ summary, range, compact = false }) => {
  const prevLabel = range === "7d" ? "vs previous 7 days" : range === "30d" ? "vs previous 30 days" : "vs previous period";
  const cards = [
    {
      key: "collected",
      icon: Wallet,
      label: "Rent collected",
      value: summary.collected,
      format: kes,
      change: summary.collectedChange ?? undefined,
      changeLabel: summary.collectedChange !== null ? prevLabel : undefined,
      hint: rangeLong(range),
    },
    {
      key: "rate",
      icon: Landmark,
      label: "Collection rate",
      value: summary.collectionRate,
      format: (v) => `${v}%`,
      hint: summary.expected !== null ? `of ${kes(summary.expected)} rent due` : undefined,
      emptyHint: "No rent fell due in this period",
    },
    {
      key: "outstanding",
      icon: AlertTriangle,
      label: "Outstanding rent",
      value: summary.outstanding,
      format: kes,
      tone: summary.overdue > 0 ? "danger" : "default",
      hint: summary.overdue > 0 ? `${kes(summary.overdue)} past its due date` : "Nobody is behind",
    },
    {
      key: "occupancy",
      icon: Building2,
      label: "Occupancy",
      value: summary.occupancyRate,
      format: (v) => `${Math.round(v)}%`,
      hint: `${summary.activeLeases} active lease${summary.activeLeases === 1 ? "" : "s"} · ${summary.properties} propert${summary.properties === 1 ? "y" : "ies"}`,
      emptyHint: "No lettable properties yet",
    },
    {
      key: "deposits",
      icon: PiggyBank,
      label: "Deposits held",
      value: summary.depositsHeld,
      format: kes,
      hint: `${kes(summary.deposits)} received · ${kes(summary.depositsOutstanding)} still due`,
    },
    {
      key: "pending",
      icon: Clock3,
      label: "Awaiting confirmation",
      value: summary.pending,
      format: kes,
      tone: summary.pendingCount ? "warn" : "default",
      hint: summary.pendingCount ? `${summary.pendingCount} payment${summary.pendingCount === 1 ? "" : "s"} to check` : "Nothing to check",
    },
  ];
  const shown = compact ? cards.filter((c) => ["collected", "outstanding", "occupancy", "pending"].includes(c.key)) : cards;
  return (
    <div className={compact ? "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" : "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"}>
      {shown.map(({ key, ...c }) => (
        <AnalyticsSummaryCard key={key} {...c} />
      ))}
    </div>
  );
};
AnalyticsSummaryRow.propTypes = { summary: PropTypes.object.isRequired, range: PropTypes.string.isRequired, compact: PropTypes.bool };

export default AnalyticsSummaryRow;
