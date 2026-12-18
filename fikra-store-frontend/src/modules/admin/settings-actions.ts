import { toast } from "sonner";
import { api, mediaUrl } from "@/shared/lib/api";
import type { AppContextValue } from "@/app/contexts/app-context";
import type { SocialLink } from "@/shared/lib/socials";
import type { StoreSettings } from "@/shared/lib/app-state";

export function createSettingsActions(opts: {
  app: AppContextValue;
  draft: StoreSettings;
  patch: (next: Partial<StoreSettings>) => void;
  setLogoUploading: (value: boolean) => void;
  setIconUploading: (value: string | null) => void;
  t: (key: string) => string;
}) {
  const { app, draft, patch, setLogoUploading, setIconUploading, t } = opts;
  const uploadSocialIcon = async (id: string, file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.type)) {
      toast.error(t("settings.imageType"));
      return;
    }
    setIconUploading(id);
    try {
      const [item] = await app.uploadMedia([file]);
      if (!item) throw new Error(t("editor.uploadFailed"));
      patchSocial(id, { icon: mediaUrl(item.url) ?? item.url });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setIconUploading(null);
    }
  };
  const uploadImage = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      toast.error(t("settings.imageType"));
      return;
    }
    setLogoUploading(true);
    try {
      const [item] = await app.uploadMedia([file]);
      if (!item) throw new Error(t("editor.uploadFailed"));
      const value = mediaUrl(item.url) ?? item.url;
      patch({ logo: value });
      app.saveSettings({ logo: value });
      await api.saveBranding({
        storeName: draft.storeName,
        logoUrl: value,
        whatsapp: draft.whatsapp,
      });
      toast.success(t("common.done"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setLogoUploading(false);
    }
  };
  const patchSocial = (id: string, next: Partial<SocialLink>) =>
    patch({ socials: draft.socials.map((item) => (item.id === id ? { ...item, ...next } : item)) });
  const addSocial = () =>
    patch({
      socials: [
        ...draft.socials,
        {
          id: `social-${Date.now()}`,
          channel: "custom",
          label: "",
          url: "",
          icon: null,
          visible: true,
        },
      ],
    });
  const removeSocial = (id: string) =>
    patch({ socials: draft.socials.filter((item) => item.id !== id) });
  const clearImage = async () => {
    patch({ logo: null });
    app.saveSettings({ logo: null });
    try {
      await api.saveBranding({
        storeName: draft.storeName,
        logoUrl: null,
        whatsapp: draft.whatsapp,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    }
  };
  return { uploadImage, patchSocial, addSocial, removeSocial, uploadSocialIcon, clearImage };
}
