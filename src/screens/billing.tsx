import { uiCount, tr } from "@/lib/ui-language";
import { useEffect, useState, type ReactNode } from "react";
import { Check, CheckCircle2, ChevronDown, Clock, ExternalLink, LoaderCircle, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { backend } from "@/features/account/backend";
import { isApiError } from "@/lib/api";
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
import { ListGroup } from "~/ui/list";
import { Loading } from "~/ui/loading";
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

function Screen({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  return (
    <>
      <TopBar title={title} back={back} />
      <main className="space-y-5 px-4 pt-2 pb-[calc(32px+var(--safe-bottom))]">{children}</main>
    </>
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
        <div className="space-y-3 rounded-2xl bg-surface p-5 text-center shadow-soft">
          <p className="text-lead font-semibold">{tr("Masuk dulu, ya")}</p>
          <p className="text-note text-muted-foreground">{tr("Paket tersimpan di akun Google-mu, jadi aktif juga di laptop.")}</p>
          <SignInButton primary />
        </div>
      </Screen>
    );
  return <>{children}</>;
}

/* --------------------------------------------------------------------- /harga */

function Methods({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label={tr("Metode yang tersedia")}>
      {METHOD_SUMMARY.map((m) => (
        <li key={m} className="rounded-lg bg-secondary px-2.5 py-1 text-caption">
          {m}
        </li>
      ))}
    </ul>
  );
}

/** What a plan offers, line by line. */
function Features({ id }: { id: PlanId }) {
  return (
    <ul className="space-y-1.5 text-body">
      {FEATURES[id].map((f) => (
        <li key={f} className="flex gap-2.5">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={2.5} />
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
}

/** "Rp34.900 / 30 hari". */
const priceLine = (id: PlanId, price: number) => (id === "free" ? "Rp0" : `${rupiah(price)} / ${uiCount(PLANS[id].days, "hari")}`);
const perMonth = (price: number) => tr("Setara $0 per bulan", rupiah(Math.round(price / 12 / 100) * 100));

/** Prelaunch: nothing to buy yet, so a plan is one row (name, for whom, price) that opens to what it offers. */
function PlanRow({ id }: { id: PlanId }) {
  const { price } = usePlanPrice()(id);
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 active:bg-accent [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-lead font-semibold">{PLANS[id].name}</span>
              <span className="text-note font-medium tabular-nums">{priceLine(id, price)}</span>
            </span>
            <span className="mt-0.5 block text-note text-muted-foreground">{PLAN_FOR[id]}</span>
          </span>
          <ChevronDown aria-hidden className="size-4.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 px-4 pt-1 pb-4">
          <Features id={id} />
          <p className="text-note text-muted-foreground">
            {id === "free" ? tr("Gratis selamanya") : id === "annual" ? `${perMonth(price)} · ${tr("Hemat")} ${rupiah(ANNUAL_SAVING)} ${tr("per tahun")}` : tr("Sekali bayar, tanpa perpanjang otomatis")}
          </p>
        </div>
      </details>
    </li>
  );
}

/** A plan that can be bought now. */
function PlanCard({ id, onBuy }: { id: PlanId; onBuy: (id: PaidPlanId) => void }) {
  const plan = PLANS[id];
  const ent = useEntitlements();
  const { price, full } = usePlanPrice()(id);
  const current = ent.signedIn && ent.tier === plan.tier && (id === "free" || ent.pass?.plan === id || (ent.trial && id === "pro"));
  // A paid pass at this tier or above already covers the plan (a trial does not).
  const included = ent.signedIn && !ent.trial && tierAtLeast(ent.tier, plan.tier) && !current;

  let action: string | null = tr("Pilih $0", plan.name);
  let disabled = false;
  if (id === "free") action = null;
  else if (!ent.signedIn) action = tr("Masuk lalu pilih $0", plan.name);
  else if (included && id !== "annual") [action, disabled] = [tr("Sudah termasuk"), true];
  else if (current) action = ent.trial ? tr("Beli $0", plan.name) : tr("Perpanjang");

  const status = id === "free" ? tr("Tetap gratis setelah peluncuran") : current ? (ent.trial ? tr("Sedang kamu coba") : tr("Paketmu sekarang")) : null;

  return (
    <article className="space-y-3 rounded-2xl bg-surface p-4 shadow-soft">
      <header>
        <h2 className="flex items-center gap-2 text-title font-semibold">
          {plan.name}
          {id === "annual" && <span className="rounded-full bg-coral px-2 py-0.5 text-caption font-semibold text-coral-foreground">{tr("Paling hemat")}</span>}
        </h2>
        <p className="text-note text-muted-foreground">{PLAN_FOR[id]}</p>
      </header>
      <div>
        {full && (
          <p className="mb-0.5 flex items-center gap-2 text-note">
            <s className="text-muted-foreground tabular-nums">{rupiah(full)}</s>
            <span className="rounded-full bg-coral px-2 py-0.5 text-caption font-semibold text-coral-foreground">{id === "annual" ? tr("Diskon kode kreator") : tr("Diskon bulan pertama")}</span>
          </p>
        )}
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-display leading-tight font-bold tabular-nums">{id === "free" ? "Rp0" : rupiah(price)}</span>
          {id !== "free" && <span className="text-note text-muted-foreground">/ {uiCount(plan.days, "hari")}</span>}
        </p>
        <p className="text-note text-muted-foreground">
          {id === "free" ? tr("Gratis selamanya") : id === "annual" ? `${perMonth(price)} · ${tr("Hemat")} ${rupiah(ANNUAL_SAVING)} ${tr("per tahun")}` : tr("Sekali bayar, tanpa perpanjang otomatis")}
        </p>
      </div>
      <Features id={id} />
      {status && <p className="text-note font-semibold text-brand">{status}</p>}
      {action && (
        <Button size="lg" variant={disabled ? "secondary" : "primary"} disabled={disabled} onClick={() => onBuy(id as PaidPlanId)}>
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

  if (PRELAUNCH && !buyer)
    return (
      <Screen title={tr("Paket")} back={tr("Kembali")}>
        <section className="rounded-2xl bg-brand-soft p-4">
          <h2 className="text-head leading-snug font-bold text-balance">{tr("Semuanya gratis selama prelaunch")}</h2>
          <p className="mt-1.5 text-body text-foreground/80">{tr("Pakai semua aplikasi tanpa bayar sampai AU Studio resmi diluncurkan.")}</p>
        </section>
        <ListGroup title={tr("Harga setelah peluncuran")} className="-mx-4">
          {ORDER.map((id) => (
            <PlanRow key={id} id={id} />
          ))}
        </ListGroup>
      </Screen>
    );

  return (
    <Screen title={tr("Paket")} back={tr("Kembali")}>
      <p className="px-1 text-body text-muted-foreground">{tr("Semua paket sekali bayar, tanpa kartu dan tanpa perpanjang otomatis.")}</p>

      {PRELAUNCH && (
        <p className="rounded-2xl bg-brand-soft px-4 py-3 text-note" role="status">
          {tr("Akun")} {role === "admin" ? "admin" : "reviewer"}{tr(": pembelian dibuka untuk uji pembayaran.")}
        </p>
      )}
      {!PRELAUNCH && ent.signedIn && (
        <p className="rounded-2xl bg-brand-soft px-4 py-3 text-note">
          <span className="font-semibold">{planName}</span>{" "}
          {ent.endsAt ? tr("aktif sampai $0", formatDate(ent.endsAt)) : ent.lapsed ? tr("paket sebelumnya habis $0", formatDate(ent.lapsed.endsAt)) : tr("paketmu sekarang")}
        </p>
      )}

      <div className="space-y-3">
        {ORDER.map((id) => (
          <PlanCard key={id} id={id} onBuy={buy} />
        ))}
      </div>

      <section className="rounded-2xl bg-surface p-4 shadow-soft">
        <h2 className="text-lead font-semibold">{tr("Bayar pakai apa?")}</h2>
        <p className="mt-1 text-note text-muted-foreground">{tr("Pilih metodenya di halaman pembayaran. Paket langsung aktif begitu pembayaran masuk.")}</p>
        <Methods className="mt-3" />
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
    <div className={cn("flex justify-between gap-4 text-body", strong && "text-lead font-semibold", muted && "text-muted-foreground")}>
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
      <section className="space-y-2 rounded-2xl bg-surface p-5 shadow-soft">
        <h2 className="text-note font-semibold text-muted-foreground">{tr("Ringkasan pesanan")}</h2>
        <Row label={tr("Paket $0", plan.name)} value={tr("$0 hari", plan.days)} muted />
        <Row label={tr("Harga")} value={rupiah(quote?.price ?? plan.price)} />
        {quote?.discount ? <Row label={quote.reason ?? tr("Potongan")} value={`−${rupiah(quote.discount)}`} /> : null}
        <div className="border-t" />
        <Row label="Total" value={quote ? rupiah(quote.amount) : "…"} strong />
        <p className="text-caption text-muted-foreground">
          {queued
            ? tr("Paketmu sekarang masih aktif, jadi $0 mulai $1 dan berlaku sampai $2.", plan.name, formatDate(start), formatDate(addDays(start, plan.days)))
            : tr("Aktif setelah pembayaran berhasil, sampai $0.", formatDate(addDays(start, plan.days)))}
          {ent.trial && " " + tr("Masa coba Pro-mu diganti paket ini.")}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-note font-semibold">{tr("Pembayaran")}</h2>
        <p className="px-1 text-note text-muted-foreground">{tr("Kamu akan dibawa ke halaman pembayaran. Pilih metode di sana, lalu kembali ke sini otomatis setelah selesai.")}</p>
        <Methods className="px-1" />
      </section>

      <div className="space-y-2.5">
        <Button size="lg" disabled={!quote || busy} onClick={() => void pay()}>
          {busy ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <ExternalLink aria-hidden className="size-4.5" />}
          {tr("Bayar")} {quote ? rupiah(quote.amount) : ""}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-caption text-muted-foreground">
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
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-6 text-center shadow-soft">
      {icon}
      <p className="text-title font-semibold">{title}</p>
      {children}
    </section>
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
      <Result icon={<XCircle aria-hidden className="size-11 text-muted-foreground" />} title={tr("Pembayaran tidak ditemukan")}>
        <p className="text-body text-muted-foreground">{errorText(error)}</p>
        <Button size="lg" onClick={() => navigate({ name: "plans" }, { replace: true })}>
          {tr("Lihat paket")}
        </Button>
      </Result>
    );
  if (!p && error)
    return (
      <Result icon={<Clock aria-hidden className="size-11 text-muted-foreground" />} title={tr("Status belum bisa dicek")}>
        <p className="text-body text-muted-foreground">{errorText(error)}</p>
        <p className="text-body">{tr("Kalau kamu sudah membayar, jangan bayar ulang dulu. Layar ini terus mencoba lagi.")}</p>
        <Button size="lg" disabled={checking} onClick={() => void check()}>
          {checking ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <RefreshCw aria-hidden className="size-4.5" />} {tr("Coba lagi")}
        </Button>
      </Result>
    );
  if (!p) return <Loading />;
  const plan = PLANS[p.plan];

  if (p.status === "paid")
    return (
      <Result icon={<CheckCircle2 aria-hidden className="size-11 text-success" />} title={tr("$0 aktif", plan.name)}>
        <p className="text-body text-muted-foreground">
          {p.passStartsAt && new Date(p.passStartsAt) > now()
            ? tr("Mulai $0 (setelah paketmu sekarang habis), sampai $1.", formatDate(p.passStartsAt), formatDate(p.passEndsAt!))
            : tr("Berlaku sampai $0. Tidak diperpanjang otomatis.", formatDate(p.passEndsAt!))}
        </p>
        <p className="text-caption text-muted-foreground">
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
        <p className="text-body text-muted-foreground">
          {p.status === "failed"
            ? tr("Pembayaran ditolak atau dibatalkan. Kalau saldomu sudah terpotong, dana kembali otomatis dari penyedia.")
            : tr("Link pembayaran sudah kedaluwarsa. Buat pesanan baru untuk mencoba lagi.")}
        </p>
        <p className="text-caption text-muted-foreground">
          {plan.name} · {rupiah(p.amount)} · {p.reference}
        </p>
        <Button size="lg" onClick={() => navigate({ name: "checkout", plan: p.plan }, { replace: true })}>
          <RefreshCw aria-hidden className="size-4.5" /> {tr("Coba lagi")}
        </Button>
      </Result>
    );

  return (
    <>
      <section className="space-y-4 rounded-2xl bg-surface p-5 shadow-soft">
        <div className="flex items-baseline justify-between">
          <span className="text-note text-muted-foreground">
            {plan.name} · {uiCount(plan.days, "hari")}
          </span>
          <span className="text-head font-bold tabular-nums">{rupiah(p.amount)}</span>
        </div>
        <p className="flex items-center gap-2 text-note text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />
          {error ? tr("Status terakhir belum bisa dicek. Mencoba lagi…") : tr("Layar ini berubah sendiri begitu pembayaranmu terkonfirmasi.")}
        </p>
        <p className="flex items-center gap-1.5 rounded-xl bg-warning/15 px-3 py-2 text-note">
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
        <p className="text-center text-caption text-muted-foreground">{tr("No. pesanan")} {p.reference}</p>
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
