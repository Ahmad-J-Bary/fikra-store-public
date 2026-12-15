import { useEffect, useState } from "react";

/* ---------------- loading helper ---------------- */
export function useSimulatedLoad(ms = 550) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const id = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return loading;
}
