import { z } from "zod";

export const localizedSchema = z.object({
  ar: z.string(),
});

export const sectionKeySchema = z.enum([
  "hero",
  "categories",
  "featured",
  "offers",
  "new",
  "about",
]);

export const homeSectionsSchema = z.object({
  hero: z.boolean(),
  categories: z.boolean(),
  featured: z.boolean(),
  offers: z.boolean(),
  new: z.boolean(),
  about: z.boolean(),
});

export const bannerSchema = z.object({
  id: z.string().min(1),
  titleKey: z.string(),
  bodyKey: z.string(),
  title: localizedSchema.optional(),
  body: localizedSchema.optional(),
  hue: z.number(),
  active: z.boolean(),
  href: z.string().min(1),
  image: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

export const homePayloadSchema = z.object({
  banners: z.array(bannerSchema),
  sections: homeSectionsSchema,
});

export const bannerWriteSchema = z.object({
  id: z.string().min(1).optional(),
  titleKey: z.string().optional(),
  bodyKey: z.string().optional(),
  title: localizedSchema.optional(),
  body: localizedSchema.optional(),
  hue: z.number().optional(),
  active: z.boolean().optional(),
  href: z.string().min(1),
  image: z.string().nullable().optional(),
});

export type Localized = z.infer<typeof localizedSchema>;
export type SectionKey = z.infer<typeof sectionKeySchema>;
export type HomeSections = z.infer<typeof homeSectionsSchema>;
export type Banner = z.infer<typeof bannerSchema>;
export type HomePayload = z.infer<typeof homePayloadSchema>;
export type BannerWrite = z.infer<typeof bannerWriteSchema>;

export const DEFAULT_HOME_SECTIONS: HomeSections = {
  hero: true,
  categories: true,
  featured: true,
  offers: true,
  new: true,
  about: true,
};

export const DEFAULT_HOME_BANNERS: Banner[] = [
  {
    id: "b1",
    titleKey: "home.hero1Title",
    bodyKey: "home.hero1Body",
    hue: 142,
    active: true,
    href: "/shop",
  },
  {
    id: "b2",
    titleKey: "home.hero2Title",
    bodyKey: "home.hero2Body",
    hue: 28,
    active: true,
    href: "/shop?offers=1",
  },
  {
    id: "b3",
    titleKey: "home.hero3Title",
    bodyKey: "home.hero3Body",
    hue: 210,
    active: true,
    href: "/shop?cat=home",
  },
];
