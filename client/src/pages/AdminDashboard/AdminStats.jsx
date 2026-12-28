import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { Building2, ClipboardCheck, Flag, KeyRound, Users } from "lucide-react";
import AnalyticsSummaryCard from "@/components/analytics/AnalyticsSummaryCard";

/** Platform counts at a glance. Cards that need action link to where it's done. */
const AdminStats = ({ stats, suspendedCount }) => {
  const s = stats || {};
  const cards = [
    { key: "users", icon: Users, label: "Users", value: s.totalUsers, hint: `${s.totalTenants ?? 0} tenants · ${s.totalLandlords ?? 0} landlords · ${s.totalAgents ?? 0} agents` },
    { key: "props", icon: Building2, label: "Properties", value: s.totalProperties, hint: `${s.availableProperties ?? 0} available · ${s.occupiedProperties ?? 0} occupied` },
    { key: "tenants", icon: KeyRound, label: "Tenants", value: s.totalTenants, hint: suspendedCount ? `${suspendedCount} accounts suspended` : "No suspended accounts" },
    { key: "approvals", icon: ClipboardCheck, label: "Pending approvals", value: s.pendingApprovals, tone: s.pendingApprovals ? "warn" : "default", hint: s.pendingApprovals ? "Landlords and agents waiting" : "Nobody waiting", to: "/admin/onboarding" },
    { key: "reports", icon: Flag, label: "Open listing reports", value: s.openReports, tone: s.openReports ? "danger" : "default", hint: s.openReports ? "Listings flagged by users" : "Nothing flagged", to: "/admin/reports" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      {cards.map(({ key, to, ...c }) => {
        const card = <AnalyticsSummaryCard {...c} format={(v) => Number(v).toLocaleString("en-KE")} className={to ? "h-full transition-colors hover:border-primary/50" : "h-full"} />;
        return to ? (
          <Link key={key} to={to} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {card}
          </Link>
        ) : (
          <div key={key}>{card}</div>
        );
      })}
    </div>
  );
};
AdminStats.propTypes = { stats: PropTypes.object, suspendedCount: PropTypes.number };

export default AdminStats;
