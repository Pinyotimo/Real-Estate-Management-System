import { useCallback, useState } from "react";

/** Which series a chart's legend has switched off. */
const useHiddenSeries = () => {
  const [hidden, setHidden] = useState(() => new Set());
  const toggle = useCallback(
    (key) =>
      setHidden((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
    []
  );
  return [hidden, toggle];
};

export default useHiddenSeries;
