import { useEffect, useRef, useState, type ReactNode } from "react";

export function AdminSheet({
  label,
  dir = "rtl",
  onClose,
  children,
}: {
  label?: string;
  dir?: "rtl" | "ltr";
  onClose: () => void;
  children: ReactNode;
}) {
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);
  const dragYRef = useRef(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const setDrag = (next: number) => {
    dragYRef.current = next;
    setDragY(next);
  };

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    const previous = document.body.style.overflow;
    const syncOverflow = () => {
      document.body.style.overflow = mobile.matches ? "hidden" : previous;
    };
    syncOverflow();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mobile.matches) {
        closeRef.current();
      }
    };
    mobile.addEventListener("change", syncOverflow);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      mobile.removeEventListener("change", syncOverflow);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => closeRef.current()}
        className="fixed inset-0 z-40 bg-foreground/55 backdrop-blur-[3px] motion-safe:animate-[fade_200ms_ease-out_both] md:hidden"
      />
      <aside
        dir={dir}
        aria-label={label}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-4xl border-x border-t border-border bg-card shadow-pop md:static md:z-auto md:flex md:h-full md:max-h-full md:min-h-0 md:w-100 md:shrink-0 md:flex-col md:overflow-hidden md:rounded-none md:border-0 md:bg-transparent md:shadow-none " +
          (dragY === 0 ? "motion-safe:transition-transform motion-safe:duration-200" : "")
        }
      >
        <div
          aria-hidden="true"
          className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 active:cursor-grabbing md:hidden"
          onTouchStart={(event) => {
            startY.current = event.touches[0]?.clientY ?? null;
            setDrag(0);
          }}
          onTouchMove={(event) => {
            if (startY.current == null) return;
            const dy = (event.touches[0]?.clientY ?? startY.current) - startY.current;
            setDrag(Math.max(0, dy));
          }}
          onTouchEnd={() => {
            if (dragYRef.current > 110) closeRef.current();
            startY.current = null;
            setDrag(0);
          }}
          onTouchCancel={() => {
            startY.current = null;
            setDrag(0);
          }}
        >
          <span className="h-1.5 w-12 rounded-full bg-border" />
        </div>
        {children}
      </aside>
    </>
  );
}
