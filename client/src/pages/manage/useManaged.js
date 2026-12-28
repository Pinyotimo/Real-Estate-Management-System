import { useCallback, useEffect, useState } from "react";
import API from "@/api";
import { apiError } from "@/lib/format";

// Small data hook for the manager pages.
export const useManaged = (path) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await API.get(path);
      setData(res.data.data);
    } catch (err) {
      setError(apiError(err, "We couldn't load this page."));
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, loading, error, reload: load };
};
