import { STORE } from "./store-config";

/** Built-in channels the admin gets out of the box, plus any channel the admin adds. */
export type SocialChannel =
  "whatsapp" | "instagram" | "facebook" | "tiktok" | "telegram" | "custom";

export interface SocialLink {
  id: string;
  channel: SocialChannel;
  /** Text next to the icon. Empty means the built-in label for the channel. */
  label: string;
  url: string;
  /** Uploaded logo, used by custom channels. */
  icon: string | null;
  visible: boolean;
}

export const BUILTIN_SOCIALS = ["whatsapp", "instagram", "facebook", "tiktok", "telegram"] as const;

/** i18n key of the built-in label. Custom channels use their own label. */
export function socialLabelKey(channel: SocialChannel): string {
  return channel === "custom" ? "social.custom" : `social.${channel}`;
}

export function defaultSocials(): SocialLink[] {
  return [
    {
      id: "social-whatsapp",
      channel: "whatsapp",
      label: "",
      url: `https://wa.me/${STORE.whatsapp}`,
      icon: null,
      visible: true,
    },
    {
      id: "social-instagram",
      channel: "instagram",
      label: "",
      url: "https://www.instagram.com/fikra.store11",
      icon: null,
      visible: true,
    },
    {
      id: "social-facebook",
      channel: "facebook",
      label: "",
      url: "https://www.facebook.com/people/متجر-فكرة-FIKRA-STORE/61553662280236/",
      icon: null,
      visible: true,
    },
    {
      id: "social-tiktok",
      channel: "tiktok",
      label: "",
      url: "https://www.tiktok.com/@._.fikra.store",
      icon: null,
      visible: true,
    },
    {
      id: "social-telegram",
      channel: "telegram",
      label: "",
      url: "https://t.me/fikra_store",
      icon: null,
      visible: true,
    },
  ];
}
