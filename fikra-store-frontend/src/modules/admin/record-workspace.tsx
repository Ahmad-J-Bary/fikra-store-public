import type { ReactNode } from "react";

/** Same split as products: panel on the physical left, list on the remaining side. */
export function RecordWorkspace({
  open,
  panel,
  isRtl,
  children,
}: {
  open: boolean;
  panel: ReactNode;
  isRtl: boolean;
  children: ReactNode;
}) {
  return (
    <div dir="ltr" className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:items-stretch">
      {open ? panel : null}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="order-2 flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {children}
      </div>
    </div>
  );
}

export const selectedRecordClass = "border-primary ring-2 ring-primary/30";
