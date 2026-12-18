import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppProvider, useApp } from "../shared/lib/app-state";
import { Toaster } from "../shared/ui/sonner";

function NotFoundPage() {
  const app = useApp();
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="ltr-iso text-6xl font-black text-muted-foreground">404</p>
        <h1 className="mt-3 text-2xl font-black">{app.t("content.notFoundTitle")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{app.t("content.notFoundBody")}</p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-2xl bg-primary px-5 font-bold text-primary-foreground"
        >
          {app.t("content.home")}
        </Link>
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
          حدث خطأ غير متوقع. أعد المحاولة، أو ارجع إلى الصفحة الرئيسية.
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
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl border bg-surface px-4 text-sm font-bold"
          >
            الرجوع للرئيسية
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
      { title: "متجر فكرة | FIKRA STORE" },
      {
        name: "description",
        content: "متجر فكرة — منتجات ذكية مختارة، وطلب سهل عبر واتساب.",
      },
      { name: "author", content: "FIKRA STORE" },
      { property: "og:title", content: "متجر فكرة | FIKRA STORE" },
      { property: "og:description", content: "منتجات ذكية مختارة، وطلب سهل عبر واتساب." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "64x64" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { property: "og:image", content: "/icon-512.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Cairo:wght@400;600;700;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Montserrat:wght@400;600;700;800;900&family=Noto+Sans+Arabic:wght@400;600;800&family=Poppins:wght@400;600;700;800&family=Readex+Pro:wght@400;600;700&family=Tajawal:wght@400;500;700;800&display=swap",
      },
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

function DeviceFrame({ children }: { children: ReactNode }) {
  const { device } = useApp();
  if (!device || device === "desktop") return <>{children}</>;
  const width = device === "phone" ? 402 : 834;
  return (
    <div className="mx-auto my-3 w-full px-2" style={{ maxWidth: width + 24 }}>
      <div
        className="overflow-hidden rounded-[2rem] border-4 border-ink/70 shadow-pop"
        style={{ maxWidth: width }}
      >
        {children}
      </div>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <div>
          <DeviceFrame>
            {/* Required: nested routes render here. */}
            <Outlet />
          </DeviceFrame>
        </div>
        <Toaster position="top-center" />
      </AppProvider>
    </QueryClientProvider>
  );
}
