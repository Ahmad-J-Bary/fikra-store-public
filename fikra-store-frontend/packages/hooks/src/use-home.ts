import { useEffect, useState } from "react";
import { getHome } from "@fikra/services/public";
import { DEFAULT_HOME_BANNERS, DEFAULT_HOME_SECTIONS, type HomePayload } from "@fikra/types";

/** Load the public homepage payload after mount. Prefer a route loader for SSR. */
export function useHome(initial?: HomePayload) {
  const [home, setHome] = useState<HomePayload>(
    initial ?? { banners: DEFAULT_HOME_BANNERS, sections: DEFAULT_HOME_SECTIONS },
  );

  useEffect(() => {
    let cancelled = false;
    void getHome().then((payload) => {
      if (!cancelled) setHome(payload);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return home;
}
