import { uiCount, tr } from "@/lib/ui-language";
import { useEffect, useState, type ReactNode } from "react";
import { Check, CheckCircle2, ChevronDown, CircleX, Clock, ExternalLink, LoaderCircle, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { appIconLabels } from "@/components/app-icon/app-icon-ids";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { backend } from "@/features/account/backend";
import { isApiError } from "@/lib/api";
import { addDays, formatDate, now } from "@/features/account/clock";
import { nextPassStart } from "@/features/account/entitlements";
import { CheckoutLegalNote } from "@/features/account/legal";
import { methodName } from "@/features/account/payment-methods";
import { ANNUAL_SAVING, PLAN_FOR, usePlanPrice } from "@/features/account/plan-pricing";
import { appsAddedBy, canBuy, PAID_PLANS, PLANS, PRELAUNCH, PROJECT_LIMITS, rupiah, tierAtLeast, type PaidPlanId, type PlanId, type Tier } from "@/features/account/plans";
import type { Payment } from "@/features/account/types";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { SignInButton, SignInSheet } from "~/features/account/sign-in";
import { Button } from "~/ui/button";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { Loading } from "~/ui/loading";
import { BottomBar } from "~/ui/toolbar";
import { TopBar } from "~/ui/top-bar";

/*
 * Plans and paying on the phone: the same plans, prices and API as the studio's pricing,
 * checkout and payment pages (app/src/features/account/pages), drawn with Lite's own parts.
 * Paying leaves for the payment provider's page; it sends the payer back to /bayar/:id.
 */

const ORDER: PlanId[] = ["free", "plus", "pro", "annual"];

const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : tr("Terjadi kesalahan. Coba lagi."));

/** Leaves for the payment provider's page. Coming back (or Back) lands on the status screen, not the checkout. */
function goToPaymentPage(paymentId: string, url: string) {
  history.replaceState(history.state, "", `/bayar/${encodeURIComponent(paymentId)}`);
  window.location.assign(url);
}

/** Title, content, and the one main action (with what must be read before it) in a bar that stays at the bottom. */
function Screen({ title, back, bar, barNote, children }: { title: string; back: string; bar?: ReactNode; barNote?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar large title={title} back={back} />
      <main className="flex-1 space-y-6 pt-2 pb-6">{children}</main>
      {bar && (
        <div className="sticky bottom-0 z-20 border-t bg-background">
          {barNote && <div className="px-4 pt-2">{barNote}</div>}
          <BottomBar className="border-t-0">{bar}</BottomBar>
        </div>
      )}
    </div>
  );
}

/** What the screen says first: large, with a line of explanation. */
function Headline({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 px-4">
      {icon}
      <h2 className="text-display leading-tight font-bold text-balance">{title}</h2>
      <div className="space-y-2 text-lead text-muted-foreground">{children}</div>
    </div>
  );
}

const planDays = (id: PaidPlanId) => `${PLANS[id].name}, ${uiCount(PLANS[id].days, "hari")}`;

/** A screen that needs the account: waits for it, and asks a guest to sign in. */
function NeedsAccount({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  const status = useAccountStore((s) => s.status);
  const session = useAccountStore((s) => s.session);
  if (status !== "ready") return <Screen title={title} back={back}><Loading /></Screen>;
  if (!session)
    return (
      <Screen
        title={title}
        back={back}
        bar={
          <div className="min-w-0 flex-1">
            <SignInButton primary />
          </div>
        }
      >
        <Headline title={tr("Masuk dulu, ya")}>
          <p>{tr("Paket tersimpan di akun Google-mu, jadi aktif juga di laptop.")}</p>
        </Headline>
      </Screen>
    );
  return <>{children}</>;
}

/* --------------------------------------------------------------------- /harga */

/** What a plan offers besides its apps. */
const EXTRAS: Record<PlanId, () => string[]> = {
  free: () => [tr("Maksimal $0 workspace", PROJECT_LIMITS.free), tr("Preview dan unduh PNG")],
  plus: () => [tr("Maksimal $0 workspace", PROJECT_LIMITS.plus), tr("Preview dan unduh PNG")],
  pro: () => [tr("Workspace tanpa batas"), tr("Semua aplikasi baru")],
  annual: () => [tr("Workspace tanpa batas"), tr("Semua aplikasi baru"), tr("Satu kali bayar untuk 12 bulan")],
};

/** The tiers a plan covers: what it adds first, then what comes with it. */
const COVERS: Record<Tier, Tier[]> = { free: ["free"], plus: ["plus", "free"], pro: ["pro", "plus", "free"] };

/** Every app of a plan with its icon, like a phone's home screen; the same lists as the studio's pricing page. */
function PlanApps({ id }: { id: PlanId }) {
  const tiers = COVERS[PLANS[id].tier];
  return tiers.map((tier, i) => {
    const apps = appsAddedBy(tier);
    const name = PLANS[tier].name;
    return (
      <section key={tier}>
        <h3 className="flex items-baseline justify-between gap-2 text-lead font-semibold">
          {tiers.length === 1 ? tr("Aplikasi di $0", name) : i === 0 ? tr("Tambahan di $0", name) : tr("Termasuk dari $0", name)}
          <span className="text-body font-normal text-muted-foreground">{tr("$0 aplikasi", apps.length)}</span>
        </h3>
        <ul className="grid grid-cols-4 gap-y-3 pt-3">
          {apps.map((app) => (
            <li key={app} className="flex min-w-0 flex-col items-center gap-1.5 text-center text-note leading-tight">
              <AppIcon app={app} size={48} className="border" />
              {appIconLabels[app]}
            </li>
          ))}
        </ul>
      </section>
    );
  });
}

/** What a plan offers: a few lines, a note about its price, then its apps. */
function PlanContents({ id, note }: { id: PlanId; note?: string | null }) {
  return (
    <div className="space-y-5">
      <ul className="space-y-1.5 text-lead">
        {EXTRAS[id]().map((f) => (
          <li key={f} className="flex items-center gap-2.5">
            <Check aria-hidden className="size-5 shrink-0 text-brand" />
            {f}
          </li>
        ))}
      </ul>
      {note && <p className="text-body text-muted-foreground">{note}</p>}
      <PlanApps id={id} />
    </div>
  );
}

/** "Rp34.900 / 30 hari". */
const priceLine = (id: PlanId, price: number) => (id === "free" ? "Rp0" : `${rupiah(price)} / ${uiCount(PLANS[id].days, "hari")}`);
const perMonth = (price: number) => tr("Setara $0 per bulan", rupiah(Math.round(price / 12 / 100) * 100));

/** Prelaunch: nothing to buy yet, so a plan is one row (name, for whom, price) that opens to what it offers. */
function PlanRow({ id }: { id: PlanId }) {
  const { price } = usePlanPrice()(id);
  const [open, setOpen] = useState(false);
  return (
    <li className="ml-4 border-b last:border-b-0">
      <details className="group" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="flex min-h-15 cursor-pointer list-none items-center gap-3 py-3 pr-4 active:opacity-60 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-lead font-semibold">{PLANS[id].name}</span>
              <span className="text-body font-semibold tabular-nums">{priceLine(id, price)}</span>
            </span>
            <span className="mt-0.5 block text-body text-muted-foreground">{PLAN_FOR[id]}</span>
          </span>
          <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        {open && (
          <div className="pt-1 pr-4 pb-5">
            <PlanContents
              id={id}
              note={id === "free" ? tr("Gratis selamanya") : id === "annual" ? `${perMonth(price)}. ${tr("Hemat $0", rupiah(ANNUAL_SAVING))}.` : tr("Sekali bayar, tanpa perpanjang otomatis")}
            />
          </div>
        )}
      </details>
    </li>
  );
}

/** How a plan relates to the one the account has now. */
function usePlanState() {
  const ent = useEntitlements();
  return (id: PlanId) => {
    const { tier } = PLANS[id];
    const current = ent.signedIn && ent.tier === tier && (id === "free" || ent.pass?.plan === id || (ent.trial && id === "pro"));
    // A paid pass at this tier or above already covers the plan (a trial does not); a year on top of Pro is still for sale.
    const included = ent.signedIn && !ent.trial && tierAtLeast(ent.tier, tier) && !current && id !== "annual";
    return { current, included };
  };
}

/** A plan that can be picked: name, days and price on one line, so the four compare at a glance. */
function PlanOption({ id, checked, onPick }: { id: PlanId; checked: boolean; onPick: () => void }) {
  const ent = useEntitlements();
  const { price, full } = usePlanPrice()(id);
  const { current } = usePlanState()(id);
  return (
    <label className={cn("flex min-h-15 items-center gap-3 rounded-xl border px-3 py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-brand", checked ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-edge bg-surface")}>
      <input type="radio" name="plan" value={id} checked={checked} onChange={onPick} className="size-5 shrink-0 accent-brand outline-none" />
      <span className="min-w-0 flex-1">
        <span className="block text-lead font-semibold">{PLANS[id].name}</span>
        <span className={cn("block text-body", current ? "font-semibold" : "text-muted-foreground")}>
          {current ? (ent.trial ? tr("Sedang kamu coba") : tr("Paketmu sekarang")) : id === "free" ? tr("Selamanya") : uiCount(PLANS[id].days, "hari")}
        </span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block text-lead font-bold">{rupiah(price)}</span>
        {full ? (
          <s className="block text-note text-muted-foreground">{rupiah(full)}</s>
        ) : (
          id === "annual" && <span className="block text-note font-semibold text-destructive">{tr("Hemat $0", rupiah(ANNUAL_SAVING))}</span>
        )}
      </span>
    </label>
  );
}

export function PlansScreen() {
  const ent = useEntitlements();
  const role = useAccountStore((s) => s.session?.account.role);
  const buyer = canBuy(role);
  const [signInFor, setSignInFor] = useState<PaidPlanId | null>(null);
  const priceOf = usePlanPrice();
  const stateOf = usePlanState();
  // Opens on the plan the account pays for, to renew it; otherwise on Pro.
  const [choice, setPicked] = useState<PlanId | null>(null);
  const picked = choice ?? (ent.trial ? null : (ent.pass?.plan as PlanId | undefined)) ?? "pro";

  const buy = (plan: PaidPlanId) => {
    if (!ent.signedIn) return setSignInFor(plan);
    navigate({ name: "checkout", plan });
  };

  const planName = ent.tier === "free" ? "Free" : (PLANS[ent.pass?.plan as PlanId]?.name ?? "Pro");

  if (PRELAUNCH && !buyer)
    return (
      <Screen title={tr("Paket")} back={tr("Kembali")}>
        <Headline title={tr("Semuanya gratis selama prelaunch")}>
          <p>{tr("Pakai semua aplikasi tanpa bayar sampai AU Studio resmi diluncurkan.")}</p>
        </Headline>
        <FlatList title={tr("Harga setelah peluncuran")}>
          {ORDER.map((id) => (
            <PlanRow key={id} id={id} />
          ))}
        </FlatList>
      </Screen>
    );

  const plan = PLANS[picked];
  const { price, full } = priceOf(picked);
  const { current, included } = stateOf(picked);
  const action = included
    ? tr("Sudah termasuk di $0", planName)
    : picked === "free"
      ? tr("Free tidak perlu dibeli")
      : !ent.signedIn
        ? tr("Masuk lalu pilih $0", plan.name)
        : tr(current && !ent.trial ? "Perpanjang $0, $1" : "Beli $0, $1", plan.name, rupiah(price));
  const oneTime = tr("Sekali bayar, tanpa perpanjang otomatis.");
  const status =
    !ent.signedIn || (PRELAUNCH && !ent.pass)
      ? null
      : ent.endsAt
        ? tr("aktif sampai $0", formatDate(ent.endsAt))
        : ent.lapsed
          ? tr("paket sebelumnya habis $0", formatDate(ent.lapsed.endsAt))
          : null;
  const note =
    picked === "free"
      ? tr("Tetap gratis setelah peluncuran")
      : picked === "annual"
        ? `${full ? `${tr("Diskon kode kreator")}. ` : ""}${perMonth(price)}.`
        : full
          ? `${tr("Diskon bulan pertama")}. ${tr("Berikutnya $0.", rupiah(full))}`
          : status
            ? oneTime
            : null;

  return (
    <Screen
      title={tr("Paket")}
      back={tr("Kembali")}
      bar={
        <Button size="bar" variant={included || picked === "free" ? "neutral" : "primary"} disabled={included || picked === "free"} onClick={() => buy(picked as PaidPlanId)}>
          {action}
        </Button>
      }
    >
      <div className="space-y-3 px-4">
        <p className="text-body text-muted-foreground">{status ? `${planName} ${status}.` : tr("Semua paket sekali bayar, tanpa kartu dan tanpa perpanjang otomatis.")}</p>
        {PRELAUNCH && (
          <p className="text-body text-muted-foreground" role="status">
            {tr("Akun")} {role === "admin" ? "admin" : "reviewer"}
            {tr(": pembelian dibuka untuk uji pembayaran.")}
          </p>
        )}
        <fieldset className="space-y-2">
          <legend className="sr-only">{tr("Pilih paket")}</legend>
          {ORDER.map((id) => (
            <PlanOption key={id} id={id} checked={id === picked} onPick={() => setPicked(id)} />
          ))}
        </fieldset>
      </div>

      <section className="space-y-3 px-4">
        <h2 className="text-title font-bold">{tr("Isi paket $0", plan.name)}</h2>
        <p className="text-lead text-muted-foreground">{PLAN_FOR[picked]}</p>
        <PlanContents id={picked} note={note} />
      </section>

      <section className="space-y-1 px-4">
        <h2 className="text-title font-bold">{tr("Bayar pakai apa?")}</h2>
        <p className="text-lead text-muted-foreground">{tr("QRIS, virtual account, e-wallet, atau Alfamart / Indomaret. Metodenya dipilih di halaman pembayaran.")}</p>
      </section>

      <SignInSheet
        open={!!signInFor}
        onClose={() => setSignInFor(null)}
        title={tr("Masuk untuk membeli paket")}
        description={tr("Paket tersimpan di akun Google-mu, jadi aktif juga di laptop.")}
        onSignedIn={() => signInFor && navigate({ name: "checkout", plan: signInFor })}
      />
    </Screen>
  );
}

/* --------------------------------------------------------------- /checkout/:plan */

/** What is bought and what it costs, line by line, the total last and largest. */
function Details({ rows, total }: { rows: [label: ReactNode, value: ReactNode, saving?: boolean][]; total: string }) {
  return (
    <dl className="space-y-3 px-4 text-lead">
      {rows.map(([label, value, saving], i) => (
        <div key={i} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn("min-w-0 text-right font-medium break-words tabular-nums", saving && "text-destructive")}>{value}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-bold">
        <dt className="text-title">Total</dt>
        <dd className="text-head tabular-nums">{total}</dd>
      </div>
    </dl>
  );
}

function Checkout({ planId, title }: { planId: string; title: string }) {
  const session = useAccountStore((s) => s.session)!;
  const ent = useEntitlements();
  // A plan that exists, for an account allowed to buy (during prelaunch: reviewers and admins).
  const valid = (PAID_PLANS as string[]).includes(planId) && canBuy(session.account.role);
  const plan = PLANS[(valid ? planId : "pro") as PaidPlanId];
  const [quote, setQuote] = useState<{ price: number; discount: number; amount: number; reason?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (valid) void backend.billing.quote(planId as PaidPlanId).then(setQuote).catch((e) => toast.error(errorText(e)));
  }, [planId, valid]);

  useEffect(() => {
    if (valid) return;
    if (PRELAUNCH && (PAID_PLANS as string[]).includes(planId)) toast(tr("Selama prelaunch, semua paket gratis. Pembelian dibuka saat peluncuran."), { id: "prelaunch-buy" });
    navigate({ name: "plans" }, { replace: true });
  }, [valid, planId]);
  if (!valid) return null;

  const start = nextPassStart(session.passes, plan.tier, now());
  const queued = start > now();

  const pay = async () => {
    setBusy(true);
    try {
      const payment = await backend.billing.createPayment({ plan: planId as PaidPlanId });
      if (!payment.paymentUrl) throw new Error(tr("Link pembayaran tidak tersedia. Coba lagi."));
      goToPaymentPage(payment.id, payment.paymentUrl);
    } catch (e) {
      toast.error(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Screen
      title={title}
      back={tr("Paket")}
      barNote={<CheckoutLegalNote />}
      bar={
        <Button size="bar" disabled={!quote || busy} onClick={() => void pay()}>
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <ExternalLink aria-hidden />}
          {tr("Bayar")} {quote ? rupiah(quote.amount) : ""}
        </Button>
      }
    >
      <Headline title={planDays(planId as PaidPlanId)}>
        <p>
          {queued
            ? tr("Paketmu sekarang masih aktif, jadi $0 mulai $1 dan berlaku sampai $2.", plan.name, formatDate(start), formatDate(addDays(start, plan.days)))
            : tr("Aktif setelah pembayaran berhasil, sampai $0.", formatDate(addDays(start, plan.days)))}
          {ent.trial && " " + tr("Masa coba Pro-mu diganti paket ini.")}
        </p>
      </Headline>
      <Details
        rows={[
          [tr("Harga"), rupiah(quote?.price ?? plan.price)],
          ...(quote?.discount ? [[tr(quote.reason ?? "Potongan"), `−${rupiah(quote.discount)}`, true] as [ReactNode, ReactNode, boolean]] : []),
        ]}
        total={quote ? rupiah(quote.amount) : "…"}
      />
      <section className="space-y-1 px-4">
        <h2 className="text-title font-bold">{tr("Cara bayar")}</h2>
        <p className="text-lead text-muted-foreground">
          {tr("Kamu akan dibawa ke halaman pembayaran untuk memilih QRIS, virtual account, e-wallet, atau Alfamart / Indomaret. Setelah selesai, kamu kembali ke sini otomatis.")}
        </p>
        <p className="flex gap-2.5 pt-3 text-body text-muted-foreground">
          <ShieldCheck aria-hidden className="size-5 shrink-0" />
          {tr("Diproses mitra pembayaran resmi. AU Studio tidak menyimpan data kartu atau rekeningmu.")}
        </p>
      </section>
    </Screen>
  );
}

export function CheckoutScreen({ plan }: { plan: string }) {
  const name = PLANS[plan as PaidPlanId]?.name;
  const title = name ? tr("Beli $0", name) : tr("Beli paket");
  return (
    <NeedsAccount title={title} back={tr("Paket")}>
      <Checkout planId={plan} title={title} />
    </NeedsAccount>
  );
}

/* ---------------------------------------------------------------- /bayar/:id */

function Countdown({ until }: { until: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(until).getTime() - now().getTime());
  const m = Math.floor(ms / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return tr("$0 lagi", `${m}:${String(s).padStart(2, "0")}`);
}

/** Every status of a payment is this screen: what happened, the order, and one main action. */
function Status({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  return (
    <Screen title={tr("Pembayaran")} back={tr("Paket")} bar={bar}>
      {children}
    </Screen>
  );
}

/** No such payment for this account: asking again won't change it. */
const notFound = (e: unknown) => isApiError(e) && e.status === 404;

function PaymentStatus({ id }: { id: string }) {
  const setSession = useAccountStore((s) => s.setSession);
  const [p, setP] = useState<Payment | null>(null);
  /** The last check failed. The next one may work, so the screen keeps asking and recovers by itself. */
  const [error, setError] = useState<unknown>(null);
  const [checking, setChecking] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () =>
      backend.billing
        .getPayment(id)
        .then(async (next) => {
          if (!live) return;
          setP(next);
          setError(null);
          if (next.status !== "pending") clearInterval(t);
          if (next.status === "paid") setSession(await backend.auth.session());
        })
        .catch((e) => {
          if (!live) return;
          setError(e);
          if (notFound(e)) clearInterval(t);
        });
    void load();
    // The payment provider reports the result to the server; the screen asks every few seconds.
    const t = setInterval(() => void load(), 4000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id, setSession]);

  const check = async () => {
    setChecking(true);
    try {
      const next = await backend.billing.getPayment(id);
      setP(next);
      setError(null);
      if (next.status === "paid") setSession(await backend.auth.session());
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setChecking(false);
    }
  };

  /** The payment page keeps a method once chosen: cancelling is how to pick another. */
  const cancel = async () => {
    setCancelling(true);
    try {
      const next = await backend.billing.cancelPayment(id);
      setP(next);
      setConfirmCancel(false);
      if (next.status === "paid") {
        setSession(await backend.auth.session());
        toast(tr("Pembayaranmu ternyata sudah masuk, jadi tidak dibatalkan."));
      } else {
        toast(tr("Pembayaran dibatalkan. Silakan pilih metode lain."));
        navigate({ name: "checkout", plan: next.plan }, { replace: true });
      }
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setCancelling(false);
    }
  };

  if (!p && notFound(error))
    return (
      <Status
        bar={
          <Button size="bar" onClick={() => navigate({ name: "plans" }, { replace: true })}>
            {tr("Lihat paket")}
          </Button>
        }
      >
        <Headline icon={<XCircle aria-hidden className="size-14 text-muted-foreground" strokeWidth={1.7} />} title={tr("Pembayaran tidak ditemukan")}>
          <p>{errorText(error)}</p>
        </Headline>
      </Status>
    );
  if (!p && error)
    return (
      <Status
        bar={
          <Button size="bar" disabled={checking} onClick={() => void check()}>
            {checking && <LoaderCircle aria-hidden className="animate-spin" />} {tr("Coba lagi")}
          </Button>
        }
      >
        <Headline icon={<Clock aria-hidden className="size-14 text-muted-foreground" strokeWidth={1.7} />} title={tr("Status belum bisa dicek")}>
          <p>{errorText(error)}</p>
          <p className="text-foreground">{tr("Kalau kamu sudah membayar, jangan bayar ulang dulu. Layar ini terus mencoba lagi.")}</p>
        </Headline>
      </Status>
    );
  if (!p)
    return (
      <Status>
        <Loading />
      </Status>
    );
  const plan = PLANS[p.plan];
  const planRow: [ReactNode, ReactNode] = [tr("Paket"), planDays(p.plan)];
  const orderRow: [ReactNode, ReactNode] = [tr("No. pesanan"), p.reference];

  if (p.status === "paid")
    return (
      <Status
        bar={
          <Button size="bar" onClick={() => navigate({ name: "home" }, { replace: true })}>
            {tr("Lanjut menulis")}
          </Button>
        }
      >
        <Headline icon={<CheckCircle2 aria-hidden className="size-14 text-success" strokeWidth={1.7} />} title={tr("$0 aktif", plan.name)}>
          <p>
            {p.passStartsAt && new Date(p.passStartsAt) > now()
              ? tr("Mulai $0 (setelah paketmu sekarang habis), sampai $1.", formatDate(p.passStartsAt), formatDate(p.passEndsAt!))
              : tr("Berlaku sampai $0. Tidak diperpanjang otomatis.", formatDate(p.passEndsAt!))}
          </p>
        </Headline>
        <Details rows={[planRow, [tr("Metode"), methodName(p.method)], orderRow]} total={rupiah(p.amount)} />
      </Status>
    );

  if (p.status === "failed" || p.status === "expired") {
    const Icon = p.status === "failed" ? XCircle : Clock;
    return (
      <Status
        bar={
          <Button size="bar" onClick={() => navigate({ name: "checkout", plan: p.plan }, { replace: true })}>
            {tr("Coba lagi")}
          </Button>
        }
      >
        <Headline
          icon={<Icon aria-hidden className={cn("size-14", p.status === "failed" ? "text-destructive" : "text-muted-foreground")} strokeWidth={1.7} />}
          title={p.status === "failed" ? tr("Pembayaran gagal") : tr("Waktu pembayaran habis")}
        >
          <p>
            {p.status === "failed"
              ? tr("Pembayaran ditolak atau dibatalkan. Kalau saldomu sudah terpotong, dana kembali otomatis dari penyedia.")
              : tr("Link pembayaran sudah kedaluwarsa. Buat pesanan baru untuk mencoba lagi.")}
          </p>
        </Headline>
        <Details rows={[planRow, orderRow]} total={rupiah(p.amount)} />
      </Status>
    );
  }

  return (
    <Status
      bar={
        p.paymentUrl && (
          <Button size="bar" onClick={() => goToPaymentPage(p.id, p.paymentUrl!)}>
            <ExternalLink aria-hidden /> {tr("Lanjutkan pembayaran")}
          </Button>
        )
      }
    >
      <Headline title={tr("Menunggu pembayaran")}>
        <p className="flex gap-2.5" role="status">
          <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin text-brand" />
          {error ? tr("Status terakhir belum bisa dicek. Mencoba lagi…") : tr("Layar ini berubah sendiri begitu pembayaranmu terkonfirmasi.")}
        </p>
      </Headline>
      <Details rows={[planRow, [tr("Link berlaku"), <Countdown key="left" until={p.expiresAt} />], orderRow]} total={rupiah(p.amount)} />
      <FlatList>
        <FlatRow leading={<RefreshCw className={cn(checking && "animate-spin")} />} title={tr("Cek status")} chevron={false} onClick={() => !checking && !cancelling && void check()} />
        <FlatRow leading={<CircleX />} title={tr("Batalkan & pilih metode lain")} chevron={false} onClick={() => !cancelling && setConfirmCancel(true)} />
      </FlatList>
      <ConfirmSheet
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={tr("Batalkan pembayaran ini?")}
        description={tr("Kode bayar atau QRIS yang sudah dibuat tidak bisa dipakai lagi. Kamu bisa langsung buat pesanan baru dan pilih metode lain.")}
        confirmLabel={tr("Ya, batalkan")}
        onConfirm={() => void cancel()}
        busy={cancelling}
      />
    </Status>
  );
}

export function PaymentScreen({ paymentId }: { paymentId: string }) {
  return (
    <NeedsAccount title={tr("Pembayaran")} back={tr("Paket")}>
      <PaymentStatus id={paymentId} />
    </NeedsAccount>
  );
}
