import { tr, uiLanguage } from "@/lib/ui-language";
import { Images, Layers, Loader2, MessagesSquare } from "lucide-react";
import type { Project } from "@/types/story";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { SignInButton } from "~/features/account/sign-in";

/** The demo story's lead, so the picture shows a real character from "Contoh cerita". */
function lead(demo: Project | undefined) {
  const c = demo?.characters.find((x) => /kinan/i.test(x.displayName || x.name)) ?? demo?.characters[0];
  return { name: c ? c.displayName || c.name : "Kinan", src: demo && c ? avatarSrc(demo, c) : undefined, color: c?.color };
}

/** Two lines of a chat, the thing people make most in AU Studio. Illustration only, kept small. */
function HeroArt({ demo }: { demo?: Project }) {
  const who = lead(demo);
  return (
    <div aria-hidden className="mx-1 space-y-1.5 select-none">
      <div className="flex items-end gap-2">
        <Avatar name={who.name} src={who.src} color={who.color} size={26} />
        <div className="max-w-[70%] rounded-2xl rounded-bl-md bg-surface px-3 py-2 text-[13px] leading-snug shadow-soft">{tr("Udah di depan? Aku di lantai 3 nih.")}</div>
      </div>
      <div className="ml-auto w-fit max-w-[70%] rounded-2xl rounded-br-md bg-brand-soft px-3 py-2 text-[13px] leading-snug text-brand">{tr("Iya, baru sampai!")}</div>
    </div>
  );
}

/**
 * Beranda for guests: one line on what Lite makes, a picture of it, and the one way in. Back from
 * Google, the button becomes "Sedang masuk…" until the account is ready.
 */
export function GuestHero({ demo, finishing }: { demo?: Project; finishing: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="space-y-5">
      <div className="px-1">
        <h2 id="hero-title" className="text-[30px] font-extrabold leading-[1.1] tracking-tight">
          {tr("Cerita besar dimulai")}
          <br />
          {uiLanguage() === "en" ? "with" : "dari"}{" "}
          <span className="relative whitespace-nowrap">
            {tr("satu chat.")}
            <svg aria-hidden viewBox="0 0 120 8" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-2 w-[92%] text-brand">
              <path d="M2 5.5C30 2.5 70 2 118 4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </span>
        </h2>
        <p className="mt-3 text-[15px] text-muted-foreground">{tr("Tulis AU dari HP, lanjutkan di laptop.")}</p>
      </div>
      <HeroArt demo={demo} />
      {finishing ? (
        <div role="status" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-soft text-[15px] font-semibold text-brand">
          <Loader2 aria-hidden className="size-5 animate-spin" />
          {tr("Sedang masuk…")}
        </div>
      ) : (
        <SignInButton primary />
      )}
    </section>
  );
}

const FEATURES = [
  { icon: MessagesSquare, get label() { return tr("Buat percakapan"); } },
  { icon: Layers, get label() { return tr("Susun per bab"); } },
  { icon: Images, get label() { return tr("Berbagai media"); } },
];

/** What a workspace holds, in three words each. */
export function FeatureStrip() {
  return (
    <ul className="grid grid-cols-3 divide-x rounded-2xl bg-brand-soft/60 py-3.5">
      {FEATURES.map(({ icon: Icon, label }) => (
        <li key={label} className="flex flex-col gap-1.5 px-3.5">
          <Icon aria-hidden className="size-5 text-brand" />
          <span className="text-[13px] font-medium leading-snug">{label}</span>
        </li>
      ))}
    </ul>
  );
}
