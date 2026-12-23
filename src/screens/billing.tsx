import { uiCount, tr } from "@/lib/ui-language";
import { useEffect, useState, type ReactNode } from "react";
import { Check, CheckCircle2, Clock, ExternalLink, LoaderCircle, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { backend } from "@/features/account/backend";
import { addDays, formatDate, now } from "@/features/account/clock";
import { nextPassStart } from "@/features/account/entitlements";
import { CheckoutLegalNote } from "@/features/account/legal";
import { METHOD_SUMMARY, methodName } from "@/features/account/payment-methods";
import { ANNUAL_SAVING, FEATURES, PLAN_FOR, usePlanPrice } from "@/features/account/plan-pricing";
import { canBuy, PAID_PLANS, PLANS, PRELAUNCH, rupiah, tierAtLeast, type PaidPlanId, type PlanId } from "@/features/account/plans";
import type { Payment } from "@/features/account/types";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { SignInButton, SignInSheet } from "~/features/account/sign-in";
import { Button } from "~/ui/button";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { Loading } from "~/ui/loading";
import { TopBar } from "~/ui/top-bar";
import "@fontsource-variable/plus-jakarta-sans";
import "./billing.css";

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

function Screen({ title, back, onBack, children }: { title: string; back: string; onBack?: () => void; children: ReactNode }) {
  return (
    <div className="hubbit">
      <TopBar title={title} back={back} onBack={onBack} />
      <main className="space-y-5 px-4 pt-1 pb-[calc(32px+var(--safe-bottom))]">{children}</main>
    </div>
  );
}

/** A screen that needs the account: waits for it, and asks a guest to sign in. */
function NeedsAccount({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  const status = useAccountStore((s) => s.status);
  const session = useAccountStore((s) => s.session);
  if (status !== "ready") return <Screen title={title} back={back}><Loading /></Screen>;
  if (!session)
    return (
      <Screen title={title} back={back}>
        <div className="space-y-3 rounded-[24px] border bg-surface p-5 text-center shadow-soft">
          <p className="text-[15px] font-semibold">{tr("Masuk dulu, ya")}</p>
          <p className="text-[13px] text-muted-foreground">{tr("Paket tersimpan di akun Google-mu, jadi aktif juga di laptop.")}</p>
          <SignInButton primary />
        </div>
      </Screen>
    );
  return <>{children}</>;
}

/* --------------------------------------------------------------------- /harga */

/** The landing's identity motif: a phrase in a tilted chat bubble. */
function Bubble({ children, className }: { children: ReactNode; className: string }) {
  return <span className={cn("mx-0.5 inline-block -rotate-2 rounded-[0.45em] rounded-bl-[0.1em] px-[0.3em] pb-[0.06em]", className)}>{children}</span>;
}

/** The plan's name sits in a bubble that gets louder up the tiers, as on the landing. */
const NAME_BUBBLE: Record<PlanId, string> = {
  free: "bg-secondary text-foreground",
  plus: "bg-brand-soft text-brand",
  pro: "bg-brand text-brand-foreground",
  annual: "bg-coral text-white",
};

function PlanCard({ id, onBuy }: { id: PlanId; onBuy: (id: PaidPlanId) => void }) {
  const plan = PLANS[id];
  const ent = useEntitlements();
  const role = useAccountStore((s) => s.session?.account.role);
  const { price, full } = usePlanPrice()(id);
  const dark = id === "annual";
  const buyer = canBuy(role);
  const prelaunch = PRELAUNCH && !buyer;
  const current = ent.signedIn && ent.tier === plan.tier && (id === "free" || ent.pass?.plan === id || (ent.trial && id === "pro"));
  // A paid pass at this tier or above already covers the plan (a trial does not).
  const included = ent.signedIn && !ent.trial && tierAtLeast(ent.tier, plan.tier) && !current;

  let action: string | null = tr("Pilih $0", plan.name);
  let disabled = false;
  if (id === "free") action = null;
  else if (prelaunch) [action, disabled] = [tr("Segera hadir"), true];
  else if (!ent.signedIn) action = tr("Masuk lalu pilih $0", plan.name);
  else if (included && id !== "annual") [action, disabled] = [tr("Sudah termasuk"), true];
  else if (current) action = ent.trial ? tr("Beli $0", plan.name) : tr("Perpanjang");

  const status = id === "free" ? tr("Tetap gratis setelah peluncuran") : prelaunch ? tr("Gratis selama prelaunch") : current ? (ent.trial ? tr("Sedang kamu coba") : tr("Paketmu sekarang")) : null;
  const muted = dark ? "text-white/70" : "text-muted-foreground";

  return (
    <article className={cn("relative rounded-[28px] p-5", dark ? "hubbit-ink shadow-[0_24px_50px_-20px_rgb(25_25_42/0.6)]" : "border bg-surface shadow-soft")}>
      {dark && (
        <span className="absolute -top-3 right-5 rounded-full bg-[oklch(0.86_0.13_85)] px-3 py-1 text-[11px] font-bold text-[oklch(0.3_0.06_70)] shadow-soft">
          {tr("Paling hemat")}
        </span>
      )}
      <h2>
        <Bubble className={cn("px-3 py-1 text-[17px] font-extrabold", NAME_BUBBLE[id])}>{plan.name}</Bubble>
      </h2>
      <p className={cn("mt-2.5 font-serif text-[15px] leading-snug italic", dark ? "text-white/75" : "text-foreground/70")}>{PLAN_FOR[id]}</p>

      <div className="mt-4">
        {full && (
          <p className="mb-1 flex items-center gap-2 text-[13px]">
            <s className={cn("tabular-nums", muted)}>{rupiah(full)}</s>
            <span className="rounded-full bg-coral px-2 py-0.5 text-[11px] font-bold text-white">{id === "annual" ? tr("Diskon kode kreator") : tr("Diskon bulan pertama")}</span>
          </p>
        )}
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[32px] leading-tight font-extrabold tracking-tight tabular-nums">{id === "free" ? "Rp0" : rupiah(price)}</span>
          {id !== "free" && <span className={cn("text-[13px]", muted)}>/ {uiCount(plan.days, "hari")}</span>}
        </p>
        <p className={cn("text-[13px]", muted)}>
          {id === "free" ? tr("Gratis selamanya") : dark ? tr("Setara $0 per bulan", rupiah(Math.round(price / 12 / 100) * 100)) : tr("Sekali bayar, tanpa perpanjang otomatis")}
        </p>
        {dark && (
          <p className="mt-2.5 inline-flex rounded-full bg-white/12 px-3 py-1 text-[12px] font-semibold ring-1 ring-white/15">
            {tr("Hemat")} {rupiah(ANNUAL_SAVING)} {tr("per tahun")}
          </p>
        )}
      </div>

      <ul className={cn("mt-4 space-y-2 border-t pt-4 text-[14px]", dark && "border-white/15")}>
        {FEATURES[id].map((f) => (
          <li key={f} className="flex gap-2.5">
            <span
              aria-hidden
              className={cn("mt-px grid size-[18px] shrink-0 place-items-center rounded-full", dark ? "bg-white/15 text-white" : "bg-brand-soft text-brand")}
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className={dark ? "text-white/90" : undefined}>{f}</span>
          </li>
        ))}
      </ul>

      {status && (
        <p className={cn("mt-4 flex items-center gap-2 text-[13px] font-semibold", dark ? "text-white/85" : "text-coral")}>
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-coral" />
          {status}
        </p>
      )}

      {action && (
        <Button
          size="lg"
          disabled={disabled}
          onClick={() => onBuy(id as PaidPlanId)}
          className={cn(
            "mt-4 min-h-12 rounded-2xl text-[15px] font-bold",
            disabled
              ? dark
                ? "bg-white/12 text-white/60 disabled:opacity-100"
                : "bg-secondary text-muted-foreground disabled:opacity-100"
              : dark
                ? "bg-white text-[#19192a]"
                : "bg-brand text-brand-foreground",
          )}
        >
          {action}
        </Button>
      )}
    </article>
  );
}

export function PlansScreen() {
  const ent = useEntitlements();
  const role = useAccountStore((s) => s.session?.account.role);
  const buyer = canBuy(role);
  const [signInFor, setSignInFor] = useState<PaidPlanId | null>(null);

  const buy = (plan: PaidPlanId) => {
    if (!ent.signedIn) return setSignInFor(plan);
    navigate({ name: "checkout", plan });
  };

  const planName = ent.tier === "free" ? "Free" : (PLANS[ent.pass?.plan as PlanId]?.name ?? "Pro");

  return (
    // Beranda, as the button says, also when Paket was opened from a scene or a block.
    <Screen title={tr("Paket")} back={tr("Beranda")} onBack={() => navigate({ name: "home" }, { replace: true })}>
      <header className="px-1 pt-2">
        {PRELAUNCH && !buyer ? (
          <>
            <h2 className="text-[28px] leading-tight font-extrabold tracking-tight text-balance">
              {tr("Semuanya gratis")} <Bubble className="bg-coral text-white">{tr("selama prelaunch.")}</Bubble>
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              {tr("Pakai semua aplikasi tanpa bayar sampai AU Studio resmi diluncurkan. Biar nggak kaget nanti, ini harganya setelah itu.")}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-[28px] leading-tight font-extrabold tracking-tight text-balance">
              {tr("Pilih paket,")} <Bubble className="bg-brand text-brand-foreground">{tr("lanjut nulis.")}</Bubble>
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{tr("Semua paket sekali bayar, tanpa kartu dan tanpa perpanjang otomatis.")}</p>
          </>
        )}
      </header>

      {PRELAUNCH && buyer && (
        <p className="rounded-[20px] bg-brand-soft px-4 py-3 text-[13px]" role="status">
          {tr("Akun")} {role === "admin" ? "admin" : "reviewer"}{tr(": pembelian dibuka untuk uji pembayaran.")}
        </p>
      )}
      {!PRELAUNCH && ent.signedIn && (
        <p className="inline-flex items-center gap-2.5 rounded-full border bg-surface py-1 pr-4 pl-1 text-[13px] shadow-soft">
          <span className="rounded-full bg-coral-soft px-2.5 py-0.5 font-bold text-coral">{planName}</span>
          <span className="font-serif text-foreground/80 italic">
            {ent.endsAt ? tr("aktif sampai $0", formatDate(ent.endsAt)) : ent.lapsed ? tr("paket sebelumnya habis $0", formatDate(ent.lapsed.endsAt)) : tr("paketmu sekarang")}
          </span>
        </p>
      )}

      <div className="space-y-5 pt-2">
        {ORDER.map((id) => (
          <PlanCard key={id} id={id} onBuy={buy} />
        ))}
      </div>

      <section className="rounded-[28px] bg-brand-soft p-5">
        <h2 className="font-bold">{tr("Bayar pakai apa?")}</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{tr("Pilih metodenya di halaman pembayaran. Paket langsung aktif begitu pembayaran masuk.")}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {METHOD_SUMMARY.map((m) => (
            <li key={m} className="rounded-full bg-surface px-3 py-1 text-[12px] font-semibold shadow-soft">
              {m}
            </li>
          ))}
        </ul>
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

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4 text-[14px]", strong && "text-[16px] font-semibold", muted && "text-muted-foreground")}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function Checkout({ planId }: { planId: string }) {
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
    <>
      <section className="space-y-2 rounded-[24px] border bg-surface p-5 shadow-soft">
        <h2 className="text-[13px] font-semibold text-muted-foreground">{tr("Ringkasan pesanan")}</h2>
        <Row label={tr("Paket $0", plan.name)} value={tr("$0 hari", plan.days)} muted />
        <Row label={tr("Harga")} value={rupiah(quote?.price ?? plan.price)} />
        {quote?.discount ? <Row label={quote.reason ?? tr("Potongan")} value={`−${rupiah(quote.discount)}`} /> : null}
        <div className="border-t" />
        <Row label="Total" value={quote ? rupiah(quote.amount) : "…"} strong />
        <p className="text-[12px] text-muted-foreground">
          {queued
            ? tr("Paketmu sekarang masih aktif, jadi $0 mulai $1 dan berlaku sampai $2.", plan.name, formatDate(start), formatDate(addDays(start, plan.days)))
            : tr("Aktif setelah pembayaran berhasil, sampai $0.", formatDate(addDays(start, plan.days)))}
          {ent.trial && " " + tr("Masa coba Pro-mu diganti paket ini.")}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-[13px] font-semibold">{tr("Pembayaran")}</h2>
        <p className="px-1 text-[13px] text-muted-foreground">{tr("Kamu akan dibawa ke halaman pembayaran. Pilih metode di sana, lalu kembali ke sini otomatis setelah selesai.")}</p>
        <ul className="flex flex-wrap gap-1.5 px-1" aria-label={tr("Metode yang tersedia")}>
          {METHOD_SUMMARY.map((m) => (
            <li key={m} className="rounded-lg bg-surface px-2.5 py-1 text-[12px] shadow-soft">
              {m}
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-2.5">
        <Button size="lg" disabled={!quote || busy} onClick={() => void pay()}>
          {busy ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <ExternalLink aria-hidden className="size-4.5" />}
          {tr("Bayar")} {quote ? rupiah(quote.amount) : ""}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-[12px] text-muted-foreground">
          <ShieldCheck aria-hidden className="size-3.5 shrink-0" /> {tr("Diproses mitra pembayaran resmi. AU Studio tidak menyimpan data kartu atau rekeningmu.")}
        </p>
        <CheckoutLegalNote />
      </div>
    </>
  );
}

export function CheckoutScreen({ plan }: { plan: string }) {
  const name = PLANS[plan as PaidPlanId]?.name;
  return (
    <NeedsAccount title={name ? tr("Beli $0", name) : tr("Beli paket")} back={tr("Paket")}>
      <Screen title={name ? tr("Beli $0", name) : tr("Beli paket")} back={tr("Paket")}>
        <Checkout planId={plan} />
      </Screen>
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
  return <span className="tabular-nums">{`${m}:${String(s).padStart(2, "0")}`}</span>;
}

function Result({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-[24px] border bg-surface p-6 text-center shadow-soft">
      {icon}
      <p className="text-[17px] font-semibold">{title}</p>
      {children}
    </section>
  );
}

function PaymentStatus({ id }: { id: string }) {
  const setSession = useAccountStore((s) => s.setSession);
  const [p, setP] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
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
          if (next.status !== "pending") clearInterval(t);
          if (next.status === "paid") setSession(await backend.auth.session());
        })
        .catch((e) => live && setError(errorText(e)));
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

  if (error) return <p className="rounded-2xl bg-surface p-5 text-center text-[14px] shadow-soft">{error}</p>;
  if (!p) return <Loading />;
  const plan = PLANS[p.plan];

  if (p.status === "paid")
    return (
      <Result icon={<CheckCircle2 aria-hidden className="size-11 text-success" />} title={tr("$0 aktif", plan.name)}>
        <p className="text-[14px] text-muted-foreground">
          {p.passStartsAt && new Date(p.passStartsAt) > now()
            ? tr("Mulai $0 (setelah paketmu sekarang habis), sampai $1.", formatDate(p.passStartsAt), formatDate(p.passEndsAt!))
            : tr("Berlaku sampai $0. Tidak diperpanjang otomatis.", formatDate(p.passEndsAt!))}
        </p>
        <p className="text-[12px] text-muted-foreground">
          {rupiah(p.amount)} · {methodName(p.method)} · {p.reference}
        </p>
        <Button size="lg" onClick={() => navigate({ name: "home" }, { replace: true })}>
          {tr("Lanjut menulis")}
        </Button>
      </Result>
    );

  if (p.status === "failed" || p.status === "expired")
    return (
      <Result icon={<XCircle aria-hidden className="size-11 text-destructive" />} title={p.status === "failed" ? tr("Pembayaran gagal") : tr("Waktu pembayaran habis")}>
        <p className="text-[14px] text-muted-foreground">
          {p.status === "failed"
            ? tr("Pembayaran ditolak atau dibatalkan. Kalau saldomu sudah terpotong, dana kembali otomatis dari penyedia.")
            : tr("Link pembayaran sudah kedaluwarsa. Buat pesanan baru untuk mencoba lagi.")}
        </p>
        <p className="text-[12px] text-muted-foreground">
          {plan.name} · {rupiah(p.amount)} · {p.reference}
        </p>
        <Button size="lg" onClick={() => navigate({ name: "checkout", plan: p.plan }, { replace: true })}>
          <RefreshCw aria-hidden className="size-4.5" /> {tr("Coba lagi")}
        </Button>
      </Result>
    );

  return (
    <>
      <section className="space-y-4 rounded-[24px] border bg-surface p-5 shadow-soft">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-muted-foreground">
            {plan.name} · {uiCount(plan.days, "hari")}
          </span>
          <span className="text-[22px] font-bold tabular-nums">{rupiah(p.amount)}</span>
        </div>
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />
          {tr("Layar ini berubah sendiri begitu pembayaranmu terkonfirmasi.")}
        </p>
        <p className="flex items-center gap-1.5 rounded-xl bg-warning/15 px-3 py-2 text-[13px]">
          <Clock aria-hidden className="size-4 shrink-0" /> {tr("Link berlaku")} <Countdown until={p.expiresAt} /> {tr("lagi")}
        </p>
        {p.paymentUrl && (
          <Button size="lg" onClick={() => goToPaymentPage(p.id, p.paymentUrl!)}>
            <ExternalLink aria-hidden className="size-4.5" /> {tr("Lanjutkan pembayaran")}
          </Button>
        )}
        <Button size="lg" variant="secondary" disabled={checking || cancelling} onClick={() => void check()}>
          {checking ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <RefreshCw aria-hidden className="size-4.5" />} {tr("Cek status")}
        </Button>
        <Button size="lg" variant="ghost" className="text-muted-foreground" disabled={cancelling} onClick={() => setConfirmCancel(true)}>
          {tr("Batalkan & pilih metode lain")}
        </Button>
        <p className="text-center text-[12px] text-muted-foreground">{tr("No. pesanan")} {p.reference}</p>
      </section>
      <ConfirmSheet
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={tr("Batalkan pembayaran ini?")}
        description={tr("Kode bayar atau QRIS yang sudah dibuat tidak bisa dipakai lagi. Kamu bisa langsung buat pesanan baru dan pilih metode lain.")}
        confirmLabel={tr("Ya, batalkan")}
        onConfirm={() => void cancel()}
        busy={cancelling}
      />
    </>
  );
}

export function PaymentScreen({ paymentId }: { paymentId: string }) {
  return (
    <NeedsAccount title={tr("Pembayaran")} back={tr("Paket")}>
      <Screen title={tr("Pembayaran")} back={tr("Paket")}>
        <PaymentStatus id={paymentId} />
      </Screen>
    </NeedsAccount>
  );
}
