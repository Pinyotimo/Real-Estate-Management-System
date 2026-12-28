import { useCallback, useEffect, useState } from "react";
import API from "@/api";

/** Loads /api/analytics for a range. Keeps the last result on screen while a new range loads. */
const useAnalytics = (range) => {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  const key = `${range}:${tick}`;

  useEffect(() => {
    let alive = true;
    API.get("/analytics", { params: { range } })
      .then(({ data: d }) => alive && setResult({ key, data: d.data, error: "" }))
      .catch((err) => alive && setResult((prev) => ({ key, data: prev.data, error: err.response?.data?.message || "We couldn't load the analytics." })));
    return () => {
      alive = false;
    };
  }, [range, key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: result.data, loading: result.key !== key, error: result.key === key ? result.error : "", reload };
};

export default useAnalytics;
