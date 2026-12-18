import { useApp } from "@/shared/lib/app-state";
import { socialLabelKey } from "@/shared/lib/socials";
import { SocialMark } from "./SocialIcons";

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

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {links.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noreferrer nofollow"
          className="inline-flex items-center gap-2 rounded-full border bg-card py-0.5 pe-3 ps-0.5 text-[11px] font-bold transition hover:-translate-y-0.5 hover:shadow-card sm:text-xs"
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
