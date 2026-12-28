import { BannerSections } from "@/modules/admin/settings/banner-sections";
import { CitiesSettings } from "@/modules/admin/settings/cities-settings";
import { ContactSettings } from "@/modules/admin/settings/contact-settings";
import { CurrencySettings } from "@/modules/admin/settings/currency-settings";
import { HoursInvoiceSettings } from "@/modules/admin/settings/hours-invoice-settings";
import { MarketerDefaultsSettings } from "@/modules/admin/settings/marketer-defaults-settings";
import { ProfileSettings } from "@/modules/admin/settings/profile-settings";
import { A4Preview, type Tab } from "@/modules/admin/settings-shared";
import { useSettingsPage } from "@/modules/admin/settings/settings-provider";
import { cn } from "@/shared/lib/utils";

export function SettingsSectionBody({ section }: { section: Tab }) {
  const ctx = useSettingsPage();
  const {
    app,
    draft,
    patch,
    t,
    tab,
    liveRate,
    overrideRate,
    setDraft,
    setLiveRate,
    setOverrideRate,
    logoUploading,
    iconUploading,
    uploadImage,
    patchSocial,
    addSocial,
    removeSocial,
    uploadSocialIcon,
    clearImage,
    setPolicyPreview,
  } = ctx;

  if (section === "cities") {
    return <CitiesSettings tab={tab} t={t} />;
  }

  return (
    <div
      className={cn(
        "grid gap-3",
        section === "invoice" || section === "sharing" ? "lg:grid-cols-[minmax(0,1fr)_340px]" : "",
      )}
    >
      <div className="grid content-start gap-3">
        <ProfileSettings {...{ clearImage, draft, logoUploading, patch, t, tab, uploadImage }} />
        <CurrencySettings
          {...{
            app,
            draft,
            liveRate,
            overrideRate,
            patch,
            setDraft,
            setLiveRate,
            setOverrideRate,
            t,
            tab,
          }}
        />
        <ContactSettings
          {...{
            addSocial,
            draft,
            iconUploading,
            patch,
            patchSocial,
            removeSocial,
            t,
            tab,
            uploadSocialIcon,
          }}
        />
        <HoursInvoiceSettings {...{ app, draft, patch, setPolicyPreview, t, tab }} />
        <BannerSections {...{ app, t, tab }} />
        <MarketerDefaultsSettings tab={tab} />
      </div>
      {(section === "invoice" || section === "sharing") && (
        <aside className="grid content-start gap-3">
          {section === "invoice" && (
            <section className="rounded-2xl border bg-card p-3">
              <p className="mb-2 text-sm font-black">{t("settings.invoicePreview")}</p>
              <div className="rounded-xl bg-surface-muted p-2">
                <A4Preview settings={draft} />
              </div>
            </section>
          )}
          {section === "sharing" && (
            <section className="rounded-2xl border bg-card p-3">
              <p className="mb-2 text-sm font-black">{t("settings.whatsappPreview")}</p>
              <div className="overflow-hidden rounded-xl border bg-surface">
                <div className="h-20 bg-surface-muted" aria-hidden />
                <div className="p-2.5">
                  <p className="ltr-iso text-[10px] text-muted-foreground">متجر فكرة</p>
                  <p className="line-clamp-2 text-sm font-bold">{draft.seoTitle}</p>
                  <p className="line-clamp-2 text-[11px] text-muted-foreground">
                    {draft.seoDescription}
                  </p>
                </div>
              </div>
            </section>
          )}
        </aside>
      )}
    </div>
  );
}