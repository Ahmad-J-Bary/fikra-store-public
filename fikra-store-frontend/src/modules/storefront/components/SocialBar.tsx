import { useEffect, useRef } from "react";
import { useApp } from "@/shared/lib/app-state";
import { socialLabelKey, type SocialLink } from "@/shared/lib/socials";
import { SocialMark } from "./SocialIcons";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Mobile row: one swipeable line that also moves with the page scroll,
 * so the customer sees it can be swiped and discovers the other links.
 */
function SocialStrip({ links }: { links: SocialLink[] }) {
  const app = useApp();
  const { t } = app;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const phone = window.matchMedia("(max-width: 639px)");
    let progress = 0;
    let offset = 0;
    let lastSet = 0;

    const apply = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) return;
      const target = clamp(progress * max + offset, 0, max);
      const rtl = getComputedStyle(el).direction === "rtl";
      lastSet = target;
      el.scrollLeft = rtl ? -target : target;
    };

    const onPageScroll = () => {
      if (!phone.matches) return;
      progress = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
      apply();
    };

    const onStripScroll = () => {
      if (!phone.matches) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) return;
      const pos = Math.abs(el.scrollLeft);
      if (Math.abs(pos - lastSet) < 0.5) return;
      offset = pos - progress * max;
    };

    const onResize = () => apply();

    window.addEventListener("scroll", onPageScroll, { passive: true });
    el.addEventListener("scroll", onStripScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onPageScroll);
      el.removeEventListener("scroll", onStripScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [links.length]);

  return (
    <div
      ref={ref}
      className="no-scrollbar -mx-4 -my-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:my-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 sm:py-0"
    >
      {links.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noreferrer nofollow"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-card py-0.5 pe-3 ps-0.5 text-[11px] font-bold transition hover:-translate-y-0.5 hover:shadow-card sm:text-xs"
        >
          <SocialMark link={link} className="size-8 shrink-0" />
          <span className="whitespace-nowrap">
            {link.label.trim() || t(socialLabelKey(link.channel))}
          </span>
        </a>
      ))}
    </div>
  );
}

/**
 * Contact and follow links from the admin settings.
 * `strip` is the labeled row between the banner and the categories.
 * `footer` is icons only, on one line, like the reference store.
 */
export function SocialLinks({ variant = "strip" }: { variant?: "strip" | "footer" }) {
  const app = useApp();
  const { t } = app;
  const links = app.settings.socials.filter((link) => link.visible && link.url.trim() !== "");
  if (links.length === 0) return null;

  if (variant === "footer") {
    return (
      <ul className="flex flex-nowrap items-center gap-2">
        {links.map((link) => {
          const label = link.label.trim() || t(socialLabelKey(link.channel));
          return (
            <li key={link.id}>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer nofollow"
                aria-label={label}
                title={label}
                className="block transition hover:scale-110"
              >
                <SocialMark link={link} className="size-9" />
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  // Full-bleed swipeable line on phones, like the category rail; wrapped and centred from sm up.
  return <SocialStrip links={links} />;
}
