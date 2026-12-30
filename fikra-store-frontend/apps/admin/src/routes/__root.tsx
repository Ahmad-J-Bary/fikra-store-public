import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../../../../src/styles.css?url";
import { AppProvider } from "@/shared/lib/app-state";
import { AdminMobileFabProvider } from "@/modules/admin/shell/admin-mobile-fab";
import { Toaster } from "@/shared/ui/sonner";

function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="ltr-iso text-6xl font-black text-muted-foreground">404</p>
        <h1 className="mt-3 text-2xl font-black">الصفحة غير موجودة</h1>
        <a
          href="/admin"
          className="mt-6 inline-flex min-h-11 items-center rounded-2xl bg-primary px-5 font-bold text-primary-foreground"
        >
          لوحة الإدارة
        </a>
      </div>
    </div>
  );
}

function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-black">تعذّر تحميل الصفحة</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حدث خطأ غير متوقع. أعد المحاولة، أو ارجع إلى لوحة الإدارة.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            إعادة المحاولة
          </button>
          <a
            href="/admin"
            className="inline-flex min-h-11 items-center rounded-xl border bg-surface px-4 text-sm font-bold"
          >
            لوحة الإدارة
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "إدارة متجر فكرة" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#d8e34f" },
    ],
    links: [
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "64x64" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/admin-manifest.webmanifest" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/admin-sw.js");
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider surface="admin">
        <AdminMobileFabProvider>
          <Outlet />
        </AdminMobileFabProvider>
        <Toaster position="top-center" />
      </AppProvider>
    </QueryClientProvider>
  );
}
