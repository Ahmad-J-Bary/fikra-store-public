import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Loader2, LogOut, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthField } from "@/modules/storefront/auth/auth-form";
import { authInputClass } from "@/modules/storefront/auth/auth-fields";
import { SocialGlyph } from "@/modules/storefront/components/SocialIcons";
import {
  ProgramBlockedCard,
  ProgramCard,
  ProgramGuestCard,
  ProgramLoading,
  ProgramPage,
  programPrimaryLinkClass,
} from "@/modules/storefront/program-page";
import { api, type MarketerMe, type MarketerPayoutKey } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import {
  APPLY_CHANNELS,
  channelPlaceholder,
  missingChannelLinks,
} from "@/shared/lib/marketer-channels";
import { cn } from "@/shared/lib/utils";
import { Money } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

export const Route = createFileRoute("/_store/marketer")({
  head: () => ({ meta: [{ title: "انضم كمسوق | متجر فكرة" }] }),
  component: MarketerPage,
});

function ChannelIcon({ id, className }: { id: string; className?: string | undefined }) {
  if (
    id === "instagram" ||
    id === "tiktok" ||
    id === "facebook" ||
    id === "whatsapp" ||
    id === "telegram"
  ) {
    return <SocialGlyph channel={id} className={className ?? "size-4"} />;
  }
  return null;
}

const PAYOUTS: { id: MarketerPayoutKey; labelKey: string; wallet: boolean }[] = [
  { id: "cash", labelKey: "marketer.payoutCash", wallet: false },
  { id: "shamcash", labelKey: "marketer.payoutShamcash", wallet: true },
  { id: "syriatel", labelKey: "marketer.payoutSyriatel", wallet: true },
];

function commissionKey(status: string): string {
  switch (status) {
    case "pending":
      return "status.commissionPending";
    case "earned":
      return "status.commissionEarned";
    case "paid":
      return "status.commissionPaid";
    case "void":
      return "status.commissionVoid";
    default:
      return "status.commissionNone";
  }
}

function MarketerPage() {
  const app = useApp();
  const { t } = app;
  const customer = app.role === "customer" ? app.customer : null;

  const [me, setMe] = useState<MarketerMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [channels, setChannels] = useState<string[]>([]);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [methods, setMethods] = useState<MarketerPayoutKey[]>([]);
  const [wallets, setWallets] = useState<Record<string, string>>({});
  const [fav, setFav] = useState<MarketerPayoutKey | "">("");
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .marketerMe()
      .then((data) => {
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        /* not signed in as a marketer */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleChannel = (id: string) => {
    setChannels((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleMethod = (id: MarketerPayoutKey) => {
    setMethods((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      setFav((current) => {
        if (next.length === 0) return "";
        if (current && next.includes(current)) return current;
        return next[0] ?? "";
      });
      return next;
    });
  };

  const submitApply = () => {
    if (busy || !customer) return;
    if (channels.length === 0) {
      setError(t("marketer.channelsRequired"));
      return;
    }
    if (missingChannelLinks(channels, links).length > 0) {
      setError(t("marketer.channelLinkRequired"));
      return;
    }
    if (methods.length === 0) {
      setError(t("marketer.payoutRequired"));
      return;
    }
    if (!fav || !methods.includes(fav)) {
      setError(t("marketer.favoriteRequired"));
      return;
    }
    for (const method of PAYOUTS) {
      if (method.wallet && methods.includes(method.id) && !(wallets[method.id] ?? "").trim()) {
        setError(t("marketer.walletRequired"));
        return;
      }
    }
    if (!agree) {
      setError(t("marketer.agreeRequired"));
      return;
    }
    setBusy(true);
    setError(null);
    void api
      .applyMarketer({
        channels,
        links: Object.fromEntries(channels.map((id) => [id, (links[id] ?? "").trim()])),
        note,
        methods: methods.map((id) => ({
          k: id,
          details: { number: wallets[id] ?? "" },
        })),
        fav,
        agree,
      })
      .then((data) => {
        setMe(data);
        toast.success(t("common.done"));
        void app.refreshProgramSession();
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : t("marketer.applyError")),
      )
      .finally(() => setBusy(false));
  };

  const signOut = () => {
    void api
      .logout()
      .catch(() => {})
      .finally(() => {
        setMe(null);
        void app.refreshProgramSession();
      });
  };

  const waiting = loading || !app.sessionChecked;
  const merchantBlocked = !waiting && app.blocksMarketerJoin && !me;
  const showDashboard = Boolean(me && me.status === "active");
  const showApplyForm = Boolean(!waiting && !merchantBlocked && !me && customer);

  if (showDashboard && me) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold text-danger hover:bg-muted"
          >
            <LogOut className="size-4" aria-hidden />
            {t("common.signOut")}
          </button>
        </div>

        <section className="mt-5 rounded-3xl border bg-card p-4">
          <p className="text-xs font-bold text-muted-foreground">{t("marketer.personalTitle")}</p>
          <p className="mt-1 text-sm font-black">
            {me.personalDiscountEnabled
              ? `${t("marketer.personalDiscount")}: ${me.personalDiscountPct}%`
              : t("marketer.personalOff")}
          </p>
        </section>

        <section className="mt-3 rounded-3xl border bg-card p-4">
          <p className="text-xs font-bold text-muted-foreground">{t("marketer.referralTitle")}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-muted-foreground">{t("marketer.myCode")}</p>
              <p className="ltr-iso mt-1 text-3xl font-black tracking-widest">{me.code}</p>
              <p className="mt-1 text-xs font-bold text-muted-foreground">
                {me.codeActive ? t("marketer.codeOn") : t("marketer.codeOff")}
                {" · "}
                {me.codeStartsAt || me.codeEndsAt
                  ? `${me.codeStartsAt ? app.date(me.codeStartsAt, true) : "—"} → ${me.codeEndsAt ? app.date(me.codeEndsAt, true) : "—"}`
                  : t("marketer.codeOpen")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  void navigator.clipboard
                    .writeText(me.code)
                    .then(() => toast.success(t("marketer.copied")))
                    .catch(() => toast.error(t("common.error")));
                }}
                className="h-11 rounded-xl font-extrabold"
              >
                <Copy className="size-4" aria-hidden />
                {t("marketer.copy")}
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  t("marketer.shareText", { code: me.code }),
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-success px-4 text-sm font-bold text-on-success"
              >
                <MessageCircle className="size-4" aria-hidden />
                {t("marketer.shareWhatsapp")}
              </a>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="rounded-2xl bg-surface-muted p-3 text-sm">
              <span className="block text-xs text-muted-foreground">
                {t("marketer.customerDiscount")}
              </span>
              <span className="ltr-iso text-lg font-black">{me.customerDiscountPct}%</span>
            </div>
            <div className="rounded-2xl bg-surface-muted p-3 text-sm">
              <span className="block text-xs text-muted-foreground">
                {t("marketer.myCommission")}
              </span>
              <span className="ltr-iso text-lg font-black">{me.commissionPct}%</span>
            </div>
          </div>
        </section>

        <section className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            {
              label: t("marketer.statsOrders"),
              value: <span className="ltr-iso">{me.stats.ordersCount}</span>,
            },
            { label: t("marketer.statsSales"), value: <Money usd={me.stats.ordersTotalUsd} /> },
            { label: t("marketer.statsPending"), value: <Money usd={me.stats.pendingUsd} /> },
            { label: t("marketer.statsEarned"), value: <Money usd={me.stats.earnedUsd} /> },
            { label: t("marketer.statsPaid"), value: <Money usd={me.stats.paidUsd} /> },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border bg-card p-3">
              <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
              <p className="mt-1 text-base font-black">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="mt-4">
          <h2 className="font-black">{t("marketer.ordersTitle")}</h2>
          {me.orders.length === 0 ? (
            <div className="mt-2 rounded-2xl border bg-card p-5 text-center">
              <p className="text-sm font-bold">{t("marketer.ordersEmpty")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t("marketer.ordersEmptyBody")}</p>
            </div>
          ) : (
            <ul className="mt-2 grid gap-2">
              {me.orders.map((order) => (
                <li
                  key={order.no}
                  className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 text-sm"
                >
                  <span className="ltr-iso font-black">{order.no}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">
                    {t(`status.${order.status}`)}
                  </span>
                  <span className="text-xs text-muted-foreground">{app.date(order.createdAt)}</span>
                  <span className="ms-auto font-bold">
                    <Money usd={order.totalUsd} />
                  </span>
                  <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-bold text-success">
                    <Money usd={order.commissionUsd} />
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      order.commissionStatus === "paid"
                        ? "bg-success-soft text-success"
                        : order.commissionStatus === "void"
                          ? "bg-muted text-muted-foreground"
                          : "bg-accent text-accent-foreground",
                    )}
                  >
                    {order.commissionStatus === "paid" && (
                      <Check className="me-1 inline size-3" aria-hidden />
                    )}
                    {t(commissionKey(order.commissionStatus))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  return (
    <ProgramPage className={showApplyForm ? "mx-auto max-w-lg px-3 pt-4 pb-6 sm:px-4" : undefined}>
      {waiting ? (
        <ProgramLoading />
      ) : merchantBlocked ? (
        <ProgramBlockedCard
          title={t("marketer.merchantBlockedTitle")}
          body={t("marketer.merchantBlockedBody")}
          action={
            <Link to="/merchant" className={programPrimaryLinkClass}>
              {t("marketer.openMerchant")}
            </Link>
          }
        />
      ) : me?.status === "pending" ? (
        <ProgramCard title={t("marketer.title")} status>
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Loader2 className="size-5" aria-hidden />
          </span>
          <h2 className="text-center text-lg font-black">{t("marketer.pendingTitle")}</h2>
          <p className="text-center text-sm text-muted-foreground">{t("marketer.pendingBody")}</p>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border bg-surface px-4 text-sm font-bold text-danger"
          >
            {t("common.signOut")}
          </button>
        </ProgramCard>
      ) : me?.status === "rejected" ? (
        <ProgramCard title={t("marketer.title")} status>
          <h2 className="text-center font-black text-danger">{t("marketer.rejectedTitle")}</h2>
          <p className="text-center text-sm text-muted-foreground">{t("marketer.rejectedBody")}</p>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border bg-surface px-4 text-sm font-bold text-danger"
          >
            {t("common.signOut")}
          </button>
        </ProgramCard>
      ) : me?.status === "suspended" ? (
        <ProgramCard title={t("marketer.title")} status>
          <h2 className="text-center font-black text-warning">{t("marketer.suspendedTitle")}</h2>
          <p className="text-center text-sm text-muted-foreground">{t("marketer.suspendedBody")}</p>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border bg-surface px-4 text-sm font-bold text-danger"
          >
            {t("common.signOut")}
          </button>
        </ProgramCard>
      ) : !customer ? (
        <ProgramGuestCard
          title={t("marketer.title")}
          body={t("marketer.loginRequired")}
          action={
            <Link
              to="/login"
              search={{ redirect: "/marketer" }}
              className={programPrimaryLinkClass}
            >
              {t("marketer.signIn")}
            </Link>
          }
          extra={
            <Link
              to="/register"
              search={{ redirect: "/marketer" }}
              className="inline-flex min-h-11 items-center justify-center text-sm font-bold text-primary underline-offset-4 hover:underline"
            >
              {t("marketer.createAccount")}
            </Link>
          }
        />
      ) : (
        <form
          className="grid gap-4 rounded-2xl border bg-card p-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitApply();
          }}
        >
          <h1 className="text-center text-lg font-black leading-snug">{t("marketer.title")}</h1>

          <AuthField id="marketer-name" label={t("auth.fullName")}>
            <Input
              id="marketer-name"
              value={customer.name}
              readOnly
              className={authInputClass(false, "h-11 text-sm md:text-sm")}
              autoComplete="name"
            />
          </AuthField>

          <div className="grid gap-2">
            <div className="grid gap-1">
              <p className="text-sm font-bold leading-snug">{t("marketer.channelsSection")}</p>
              <p className="text-xs leading-normal text-muted-foreground">
                {t("marketer.channelsHint")}
              </p>
            </div>
            {channels.length > 0 ? (
              <div className="grid gap-2">
                {channels.map((id) => {
                  const channel = APPLY_CHANNELS.find((item) => item.id === id);
                  if (!channel) return null;
                  const linkId = `marketer-link-${channel.id}`;
                  return (
                    <div
                      key={channel.id}
                      className="grid gap-2 rounded-xl border border-primary bg-surface-muted p-2"
                    >
                      <button
                        type="button"
                        aria-pressed={true}
                        onClick={() => toggleChannel(channel.id)}
                        className="flex min-h-9 w-full items-center gap-2 text-start text-sm font-bold"
                      >
                        <ChannelIcon id={channel.id} />
                        {t(channel.labelKey)}
                      </button>
                      <label className="sr-only" htmlFor={linkId}>
                        {t(channel.labelKey)} {t("marketer.channelLink")}
                      </label>
                      <Input
                        id={linkId}
                        value={links[channel.id] ?? ""}
                        onChange={(event) =>
                          setLinks((prev) => ({ ...prev, [channel.id]: event.target.value }))
                        }
                        className={authInputClass(
                          false,
                          "h-9 rounded-lg bg-card px-2.5 text-end text-xs font-medium tracking-normal [letter-spacing:0] ltr-iso sm:h-10 sm:text-sm md:text-sm",
                        )}
                        placeholder={channelPlaceholder(channel.id)}
                        inputMode="url"
                        autoComplete="url"
                        required
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {APPLY_CHANNELS.filter((channel) => !channels.includes(channel.id)).map((channel) => (
                <button
                  key={channel.id}
                  type="button"
                  aria-pressed={false}
                  onClick={() => toggleChannel(channel.id)}
                  className="inline-flex min-h-9 flex-1 basis-[calc((100%-1rem)/3)] items-center justify-center gap-1 rounded-xl border bg-surface px-2 text-xs font-bold hover:bg-muted sm:min-h-10 sm:flex-none sm:basis-auto sm:gap-1.5 sm:px-3 sm:text-sm"
                >
                  <ChannelIcon id={channel.id} className="size-3.5 sm:size-4" />
                  <span className="truncate">{t(channel.labelKey)}</span>
                </button>
              ))}
            </div>
          </div>
          <AuthField id="marketer-note" label={t("marketer.note")}>
            <Textarea
              id="marketer-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="min-h-16 rounded-xl text-sm md:text-sm"
              rows={2}
            />
          </AuthField>

          <div className="grid gap-2">
            <div className="grid gap-1">
              <p className="text-sm font-bold leading-snug">{t("marketer.payoutSection")}</p>
              <p className="text-xs leading-normal text-muted-foreground">
                {t("marketer.payoutHint")}
              </p>
            </div>
            <div className="grid gap-2">
              {PAYOUTS.map((payout) => {
                const selected = methods.includes(payout.id);
                return (
                  <div
                    key={payout.id}
                    className={cn(
                      "rounded-xl border px-3 py-2",
                      selected ? "border-primary bg-surface-muted" : "bg-surface",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleMethod(payout.id)}
                      className="flex min-h-9 w-full items-center justify-between gap-2 text-start text-sm font-bold"
                    >
                      <span>{t(payout.labelKey)}</span>
                      {selected && fav === payout.id ? (
                        <span className="rounded-md bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                          {t("marketer.favorite")}
                        </span>
                      ) : null}
                    </button>
                    {selected && payout.wallet ? (
                      <AuthField
                        id={`marketer-wallet-${payout.id}`}
                        label={t("marketer.walletNumber")}
                        required
                      >
                        <Input
                          id={`marketer-wallet-${payout.id}`}
                          value={wallets[payout.id] ?? ""}
                          onChange={(event) =>
                            setWallets((prev) => ({ ...prev, [payout.id]: event.target.value }))
                          }
                          inputMode="tel"
                          className={authInputClass(false, "mt-2 h-10 text-sm ltr-iso md:text-sm")}
                        />
                      </AuthField>
                    ) : null}
                    {selected && fav !== payout.id ? (
                      <button
                        type="button"
                        onClick={() => setFav(payout.id)}
                        className="mt-1 min-h-9 text-xs font-bold text-primary underline-offset-4 hover:underline"
                      >
                        {t("marketer.makeFavorite")}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm font-bold leading-normal">
            <Checkbox
              checked={agree}
              onCheckedChange={(value) => setAgree(value === true)}
              aria-label={t("marketer.agreeTerms")}
              className="mt-0.5"
            />
            <span>
              {t("marketer.agreePrefix")}{" "}
              <Link to="/terms" className="text-primary underline-offset-4 hover:underline">
                {t("marketer.agreeTerms")}
              </Link>
            </span>
          </label>

          {error && (
            <p role="alert" className="text-center text-xs font-bold text-danger">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy} className="h-11 rounded-xl text-sm font-extrabold">
            {busy ? t("merchant.submitting") : t("marketer.apply")}
          </Button>
        </form>
      )}
    </ProgramPage>
  );
}
