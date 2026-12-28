import { waLink } from "@/shared/lib/format";

export function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 md:size-5" aria-hidden>
      <path
        fill="#25D366"
        d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.33 4.94L2 22l5.39-1.41a10 10 0 0 0 4.65 1.18h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.99c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.2-4.93-4.4-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07.99-2.35.26-.28.56-.35.75-.35h.54c.17 0 .4-.02.62.47.24.54.8 1.86.87 2 .07.13.12.29.02.47-.1.19-.14.3-.28.46-.14.16-.3.36-.42.48-.14.14-.28.29-.12.56.16.28.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.1 1.57.74 1.84.87.27.14.45.2.52.31.06.11.06.64-.18 1.32z"
      />
    </svg>
  );
}

export function WhatsAppHeaderLink({ phone, label }: { phone: string; label: string }) {
  if (!phone.replace(/\D/g, "")) return null;
  return (
    <a
      href={waLink("", phone)}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-accent md:size-7"
    >
      <WhatsAppMark />
    </a>
  );
}
