import type { ReactNode } from "react";
import { StoreTheme } from "@/modules/storefront/theme/StoreTheme";
import { StoreChrome } from "@/modules/storefront/components/Chrome";

export function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <StoreTheme>
      <StoreChrome>{children}</StoreChrome>
    </StoreTheme>
  );
}
