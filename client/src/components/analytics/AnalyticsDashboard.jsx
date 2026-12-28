import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import AnalyticsDateFilter from "./AnalyticsDateFilter";
import AnalyticsSummaryRow from "./AnalyticsSummaryRow";
import RevenueTrendChart from "./RevenueTrendChart";
import OccupancyDonutChart from "./OccupancyDonutChart";
import PaymentCollectionChart from "./PaymentCollectionChart";
import PropertyPerformanceChart from "./PropertyPerformanceChart";
import NeighbourhoodAnalyticsChart from "./NeighbourhoodAnalyticsChart";
import ActivityTrendChart from "./ActivityTrendChart";
import NeighbourhoodTable from "./NeighbourhoodTable";
import useAnalytics from "./useAnalytics";
import { rangeLong } from "./chartTheme";

const Loading = ({ compact }) => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading analytics">
    <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-32 rounded-2xl" />
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
    {!compact && <Skeleton className="h-80 rounded-2xl" />}
  </div>
);
Loading.propTypes = { compact: PropTypes.bool };

/**
 * The analytics system. `compact` is the overview used on the admin and portfolio
 * dashboards; the full version lives at /analytics.
 */
const AnalyticsDashboard = ({ compact = false, showSummary = true, defaultRange = "6m", onData }) => {
  const [range, setRange] = useState(defaultRange);
  const { data, loading, error, reload } = useAnalytics(range);
  const rangeText = rangeLong(range).toLowerCase();
  useEffect(() => {
    if (data && onData) onData(data);
  }, [data, onData]);

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {loading && data ? "Updating…" : `Showing ${rangeText}. Figures use confirmed payments only.`}
      </p>
      <AnalyticsDateFilter value={range} onChange={setRange} />
    </div>
  );

  if (error && !data)
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-5">
        <p className="text-sm text-foreground">{error}</p>
        <Button variant="outline" size="sm" onClick={reload}>
          <RefreshCw className="h-4 w-4" /> Try again
        </Button>
      </div>
    );
  if (!data) return <Loading compact={compact} />;

  const { summary, series, occupancy, properties, neighbourhoods, activity, hasCharges } = data;
  const bucket = data.range.bucket;

  return (
    <div className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
      {toolbar}
      {showSummary && <AnalyticsSummaryRow summary={summary} range={range} compact={compact} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <RevenueTrendChart series={series} bucket={bucket} hasCharges={hasCharges} rangeText={rangeText} className="lg:col-span-2" />
        <OccupancyDonutChart data={occupancy} rate={summary.occupancyRate} />
      </div>
      {compact ? (
        <Link to="/analytics" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          Open full analytics <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            <PaymentCollectionChart series={series} bucket={bucket} />
            <PropertyPerformanceChart properties={properties} rangeText={rangeText} />
          </div>
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <NeighbourhoodAnalyticsChart neighbourhoods={neighbourhoods} rangeText={rangeText} />
            <ActivityTrendChart activity={activity} bucket={bucket} />
          </div>
          <NeighbourhoodTable neighbourhoods={neighbourhoods} />
        </>
      )}
    </div>
  );
};
AnalyticsDashboard.propTypes = { compact: PropTypes.bool, showSummary: PropTypes.bool, onData: PropTypes.func, defaultRange: PropTypes.string };

export default AnalyticsDashboard;
