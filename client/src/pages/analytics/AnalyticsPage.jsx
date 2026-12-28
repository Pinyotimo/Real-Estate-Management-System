import { ChartNoAxesCombined } from "lucide-react";
import { PageIntro } from "@/components/oasis/primitives";
import { AnalyticsDashboard } from "@/components/analytics";

/** Revenue, occupancy, collections, property and neighbourhood analytics for what you manage. */
const AnalyticsPage = () => (
  <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
    <PageIntro
      icon={ChartNoAxesCombined}
      title="Analytics"
      description="Revenue, occupancy and collections for the properties you manage, worked out from recorded payments and leases."
    />
    <AnalyticsDashboard />
  </div>
);

export default AnalyticsPage;
