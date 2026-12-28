import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import API from "@/api";
import { Skeleton } from "@/components/ui/skeleton";
import { CollectionChart, OccupancyDonut } from "./OasisCharts";

/** Rent collected and occupancy for everything this user manages (admins see all). */
const PortfolioCharts = () => {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    API.get("/rent/manage")
      .then(({ data: d }) => alive && setData(d.data))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  if (failed) return null;
  if (!data)
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  return (
    <div className="space-y-2">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CollectionChart data={data.history || []} />
        </div>
        <OccupancyDonut data={data.occupancy || []} />
      </div>
      <Link to="/manage/rent" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        Rent and deposits by household <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
};

export default PortfolioCharts;
