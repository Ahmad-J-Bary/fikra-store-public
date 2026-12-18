import { Battery, Headphones, Home, Lamp, Sparkles, Watch, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  audio: Headphones,
  watches: Watch,
  home: Home,
  charging: Battery,
  gadgets: Sparkles,
  lighting: Lamp,
};

export const categoryIcon = (slug: string): LucideIcon => icons[slug] ?? Sparkles;
