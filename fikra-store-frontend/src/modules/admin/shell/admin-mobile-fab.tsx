import { Plus } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@/shared/ui/button";

type AdminMobileFabConfig = {
  onClick: () => void;
  label: string;
};

type AdminMobileFabContextValue = {
  fab: AdminMobileFabConfig | null;
  setFab: (fab: AdminMobileFabConfig | null) => void;
};

const AdminMobileFabContext = createContext<AdminMobileFabContextValue | null>(null);

export function AdminMobileFabProvider({ children }: { children: ReactNode }) {
  const [fab, setFab] = useState<AdminMobileFabConfig | null>(null);
  const value = useMemo(() => ({ fab, setFab }), [fab]);
  return <AdminMobileFabContext.Provider value={value}>{children}</AdminMobileFabContext.Provider>;
}

function useAdminMobileFabContext() {
  const ctx = useContext(AdminMobileFabContext);
  if (!ctx) {
    throw new Error("AdminMobileFabProvider is missing");
  }
  return ctx;
}

/** Catalog list pages register a centered + on the mobile bottom bar. */
export function useRegisterAdminMobileFab(onClick: () => void, label: string) {
  const { setFab } = useAdminMobileFabContext();
  const stableClick = useCallback(() => onClick(), [onClick]);
  useEffect(() => {
    setFab({ onClick: stableClick, label });
    return () => setFab(null);
  }, [stableClick, label, setFab]);
}

export function AdminMobileFabButton() {
  const { fab } = useAdminMobileFabContext();
  if (!fab) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex -translate-y-1/2 justify-center md:hidden">
      <Button
        type="button"
        size="icon"
        onClick={fab.onClick}
        aria-label={fab.label}
        className="pointer-events-auto size-11 rounded-full bg-primary text-primary-foreground shadow-md ring-8 ring-background hover:bg-primary/90"
      >
        <Plus className="size-5" strokeWidth={2} aria-hidden />
      </Button>
    </div>
  );
}
