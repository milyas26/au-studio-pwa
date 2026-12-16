import { Fragment } from "react";
import { Image as ImageIcon, Mic } from "lucide-react";
import { formatClock, formatStoryDate } from "@/lib/story-time";
import type { Conversation, ConversationApp, Message, Project } from "@/types/story";
import { cn } from "~/lib/cn";
import { KIND_LABELS } from "./chat-logic";

/** One line about a message: its text, else what it is ("Foto", "Pesan suara 0:15"). */
export function messageSummary(m: Message): string {
  if (m.unsent) return "Pesan dihapus";
  if (m.kind === "voice") return `Pesan suara ${duration(m.durationSec)}`;
  const text = m.text.trim();
  if (m.kind === "text" || m.kind === "system") return text || "Pesan kosong";
  return text ? `${KIND_LABELS[m.kind]}: ${text}` : KIND_LABELS[m.kind];
}

const duration = (sec = 0) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

/** The look of each app's chat, close enough to recognise it while writing; the exact screen is in Lihat. */
const THEMES: Partial<Record<ConversationApp, { canvas: string; mine: string; theirs: string }>> = {
  whatsapp: { canvas: "bg-[#efeae2] dark:bg-[#0b141a]", mine: "bg-[#d9fdd3] text-[#111b21] dark:bg-[#005c4b] dark:text-white", theirs: "bg-white text-[#111b21] dark:bg-[#202c33] dark:text-white" },
  imessage: { canvas: "bg-surface", mine: "bg-[#0a84ff] text-white", theirs: "bg-[#e9e9eb] text-black dark:bg-[#26252a] dark:text-white" },
  instagram: { canvas: "bg-surface", mine: "bg-[#7f3cf5] text-white", theirs: "bg-[#efefef] text-black dark:bg-[#262626] dark:text-white" },
  messenger: { canvas: "bg-surface", mine: "bg-[#0866ff] text-white", theirs: "bg-[#f0f0f0] text-black dark:bg-[#303030] dark:text-white" },
  x: { canvas: "bg-surface", mine: "bg-[#1d9bf0] text-white", theirs: "bg-[#eff3f4] text-black dark:bg-[#2f3336] dark:text-white" },
  tiktok: { canvas: "bg-surface", mine: "bg-[#2e8cf0] text-white", theirs: "bg-[#f1f1f2] text-black dark:bg-[#2f2f2f] dark:text-white" },
  threads: { canvas: "bg-surface", mine: "bg-[#3b82f6] text-white", theirs: "bg-[#efefef] text-black dark:bg-[#262626] dark:text-white" },
};

const day = (t: string) => t.slice(0, 10);

/** The chat's background, for the whole screen behind the bubbles. */
export const chatCanvas = (app: ConversationApp) => (THEMES[app] ?? THEMES.whatsapp!).canvas;

/**
 * The messages as bubbles: the phone owner's on the right. Tapping one opens its actions
 * (Lite 16). Each bubble is a button, read out as sender, text and time.
 */
export function ChatBubbles({
  project,
  conversation,
  messages,
  pov,
  onTap,
}: {
  project: Project;
  conversation: Conversation;
  messages: Message[];
  pov: string | undefined;
  onTap?: (m: Message) => void;
}) {
  const theme = THEMES[conversation.app] ?? THEMES.whatsapp!;
  const mineClass = conversation.app === "imessage" && conversation.sms ? "bg-[#34c759] text-white" : theme.mine;
  const group = conversation.participantIds.length > 2;
  const name = (id: string) => project.characters.find((c) => c.id === id)?.displayName ?? "Tanpa nama";
  const asset = (id?: string) => (id ? project.assets.find((a) => a.id === id)?.src : undefined);

  if (messages.length === 0) {
    return (
      <div className="px-6 pt-16 text-center text-[15px] text-muted-foreground">
        Belum ada pesan. Tulis pesan pertama di bawah; ketuk "Sebagai" untuk ganti pengirim.
      </div>
    );
  }

  return (
    <ol className="flex flex-col gap-1 px-3 py-3">
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const newDay = !prev || day(prev.time) !== day(m.time);
        const mine = m.senderId === pov;
        const firstOfRun = newDay || !prev || prev.senderId !== m.senderId || prev.kind === "system";
        const quoted = m.replyToId ? messages.find((x) => x.id === m.replyToId) : undefined;
        const label = `${m.kind === "system" ? "Pesan sistem" : name(m.senderId)}: ${messageSummary(m)}, ${formatClock(m.time)}`;

        return (
          <Fragment key={m.id}>
            {newDay && (
              <li aria-hidden className="my-2 self-center rounded-lg bg-black/5 px-2.5 py-1 text-[12px] font-medium text-muted-foreground dark:bg-white/10">
                {formatStoryDate(m.time)}
              </li>
            )}
            {m.kind === "system" ? (
              <li className="my-1 self-center">
                <button type="button" disabled={!onTap} onClick={() => onTap?.(m)} aria-label={label} className="max-w-[85vw] rounded-lg bg-black/5 px-3 py-1.5 text-center text-[13px] text-muted-foreground active:opacity-70 dark:bg-white/10">
                  {m.text || "Pesan sistem kosong"}
                </button>
              </li>
            ) : (
              <li className={cn("flex flex-col", mine ? "items-end" : "items-start", firstOfRun && i > 0 && "mt-1.5")}>
                {group && !mine && firstOfRun && <span className="mb-0.5 px-3 text-[12px] font-semibold text-muted-foreground">{name(m.senderId)}</span>}
                <button
                  type="button"
                  disabled={!onTap}
                  onClick={() => onTap?.(m)}
                  aria-label={label}
                  className={cn("max-w-[78%] rounded-[18px] px-3 py-1.5 text-left text-[16px] leading-snug shadow-[0_1px_0.5px_rgb(0_0_0/0.08)] active:brightness-95", mine ? mineClass : theme.theirs)}
                >
                  {quoted && (
                    <span className="mb-1 block rounded-lg border-l-4 border-current/40 bg-black/5 px-2 py-1 text-[13px] opacity-80">
                      <span className="block font-semibold">{name(quoted.senderId)}</span>
                      <span className="line-clamp-2">{messageSummary(quoted)}</span>
                    </span>
                  )}
                  {m.unsent ? (
                    <span className="italic opacity-70">Pesan ini dihapus</span>
                  ) : m.kind === "image" ? (
                    <span className="block">
                      {asset(m.attachmentAssetId) ? (
                        <img src={asset(m.attachmentAssetId)} alt="" className="-mx-1.5 mb-1 max-h-60 w-[calc(100%+12px)] max-w-none rounded-xl object-cover" />
                      ) : (
                        <span className="flex items-center gap-1.5 opacity-80">
                          <ImageIcon aria-hidden className="size-4" /> Foto
                        </span>
                      )}
                      {m.text && <span className="whitespace-pre-wrap">{m.text}</span>}
                    </span>
                  ) : m.kind === "voice" ? (
                    <span className="flex items-center gap-2">
                      <Mic aria-hidden className="size-4" />
                      <span aria-hidden className="h-1 w-24 rounded-full bg-current opacity-30" />
                      <span className="text-[14px] tabular-nums">{duration(m.durationSec)}</span>
                    </span>
                  ) : m.kind === "text" ? (
                    <span className={cn("whitespace-pre-wrap break-words", !m.text.trim() && "italic opacity-60")}>{m.text.trim() ? m.text : "Pesan kosong"}</span>
                  ) : (
                    <span className="whitespace-pre-wrap">{messageSummary(m)}</span>
                  )}
                  <span className="mt-0.5 block text-right text-[11px] opacity-60 tabular-nums">{formatClock(m.time)}</span>
                </button>
                {m.reactions.length > 0 && (
                  <span aria-label={`Reaksi: ${m.reactions.map((r) => `${r.emoji} dari ${name(r.characterId)}`).join(", ")}`} className="-mt-1.5 rounded-full border bg-surface px-1.5 text-[14px] leading-6 shadow-soft">
                    {m.reactions.map((r) => r.emoji).join("")}
                  </span>
                )}
              </li>
            )}
          </Fragment>
        );
      })}
    </ol>
  );
}
