import { useId, useState } from "react";
import { Check, Clock, Image as ImageIcon, Info, Lock, Mic, Pencil, Reply, SmilePlus, Trash2, UserPlus, UserRound } from "lucide-react";
import { useImageUpload } from "@/features/assets/use-image-upload";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { ConversationApp, Message, Project } from "@/types/story";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { cn } from "~/lib/cn";
import { whenSettled } from "~/lib/router";
import { Sheet, SheetFooter } from "~/ui/sheet";
import { ActionSheet, type Action } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { Button } from "~/ui/button";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { APP_LABELS, GAPS, QUICK_EMOJIS, planConversation, toggleReaction } from "./chat-logic";
import { messageSummary } from "./chat-bubbles";
import { applyPlan, updateChat } from "./chat-actions";

const appIcon = (app: ConversationApp) => (app === "imessage" ? "messages" : app);
const rowClass = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-[16px] active:bg-accent";

/* ------------------------------------------------------------- participants */

/** Instagram, X, TikTok, Threads or Messenger: the DM block's app. */
function AppChooser({ apps, value, onChange, disabled }: { apps: ConversationApp[]; value: ConversationApp; onChange: (a: ConversationApp) => void; disabled?: boolean }) {
  if (apps.length < 2) return null;
  return (
    <fieldset className="mb-4">
      <legend className="mb-2 text-[14px] font-medium text-muted-foreground">Aplikasi</legend>
      <div role="radiogroup" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {apps.map((a) => (
          <button
            key={a}
            type="button"
            role="radio"
            aria-checked={a === value}
            disabled={disabled}
            onClick={() => onChange(a)}
            className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-[15px]", a === value ? "border-brand bg-brand-soft font-semibold" : "bg-surface")}
          >
            <AppIcon app={appIcon(a)} size={28} />
            {APP_LABELS[a]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * A new chat block with no one in it yet: pick who the phone owner chats with (one tap starts a
 * chat of two; more people come later from Peserta), or make a character first.
 */
export function ParticipantsPanel({
  project,
  apps,
  app,
  onApp,
  pov,
  readOnly,
  onStart,
  onNewCharacter,
}: {
  project: Project;
  apps: ConversationApp[];
  app: ConversationApp;
  onApp: (a: ConversationApp) => void;
  pov: string | undefined;
  readOnly: boolean;
  onStart: (characterId: string) => void;
  onNewCharacter: () => void;
}) {
  const owner = project.characters.find((c) => c.id === pov);
  const others = project.characters.filter((c) => c.id !== pov);
  return (
    <>
      <AppChooser apps={apps} value={app} onChange={onApp} disabled={readOnly} />
      <h2 className="text-[20px] font-semibold">{owner ? `${owner.displayName} chat dengan siapa?` : "Buat karakter dulu"}</h2>
      <p className="mt-1 mb-4 text-[15px] text-muted-foreground">
        {owner
          ? `Chat ini ada di HP ${owner.displayName}. Peserta lain bisa ditambah nanti dari tombol Peserta.`
          : "Setiap pesan dikirim oleh karakter. Karakter pertama jadi pemilik HP di cerita ini."}
      </p>
      {owner && others.length > 0 && (
        <ul className="mb-3 divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">
          {others.map((c) => (
            <li key={c.id}>
              <button type="button" disabled={readOnly} onClick={() => onStart(c.id)} className={rowClass}>
                <Avatar name={c.displayName} src={avatarSrc(project, c)} color={c.color} size={40} />
                <span className="min-w-0 flex-1 truncate">{c.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <Button variant={owner && others.length ? "secondary" : "primary"} size="lg" onClick={onNewCharacter}>
          <UserPlus aria-hidden className="size-5" /> Karakter baru
        </Button>
      )}
    </>
  );
}

/** Who is in this chat: tap to add or take someone out. The owner, and anyone who sent a message here, stay. */
export function ParticipantsSheet({
  open,
  onClose,
  project,
  blockId,
  apps,
  pov,
  onAdded,
  onNewCharacter,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  blockId: string;
  apps: ConversationApp[];
  pov: string | undefined;
  onAdded: (characterId: string) => void;
  onNewCharacter: () => void;
}) {
  // Read live: each tap changes the conversation while the sheet stays open.
  const live = useWorkspaceStore((s) => s.projects[project.id]) ?? project;
  const block = live.chapters.flatMap((c) => c.scenes).flatMap((s) => s.blocks).find((b) => b.id === blockId);
  const data = block && "conversationId" in block.data && "messages" in block.data ? block.data : undefined;
  const conversation = live.conversations.find((c) => c.id === data?.conversationId);
  const ids = conversation?.participantIds ?? [];
  const senders = new Set((data?.messages ?? []).map((m: Message) => m.senderId));

  const change = (next: { app: ConversationApp; participantIds: string[] }) => applyPlan(blockId, planConversation(live, blockId, data?.conversationId ?? "", next));
  const toggle = (id: string) => {
    if (!conversation) return;
    const on = ids.includes(id);
    change({ app: conversation.app, participantIds: on ? ids.filter((x) => x !== id) : [...ids, id] });
    if (!on) onAdded(id);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Peserta chat" description="Ketuk untuk menambah atau mengeluarkan.">
      {conversation && <AppChooser apps={apps} value={conversation.app} onChange={(a) => change({ app: a, participantIds: ids })} />}
      <ul className="divide-y overflow-hidden rounded-2xl border bg-surface">
        {live.characters.map((c) => {
          const on = ids.includes(c.id);
          const locked = on && (c.id === pov || senders.has(c.id) || ids.length <= 2);
          const why = c.id === pov ? "Pemilik HP" : senders.has(c.id) ? "Sudah mengirim pesan" : locked ? "Chat butuh dua orang" : undefined;
          return (
            <li key={c.id}>
              <button type="button" role="checkbox" aria-checked={on} aria-disabled={locked} onClick={() => !locked && toggle(c.id)} className={rowClass}>
                <Avatar name={c.displayName} src={avatarSrc(live, c)} color={c.color} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{c.displayName}</span>
                  {on && why && <span className="block text-[13px] text-muted-foreground">{why}</span>}
                </span>
                {locked ? (
                  <Lock aria-hidden className="size-4 text-muted-foreground" />
                ) : (
                  <span aria-hidden className={cn("flex size-6 items-center justify-center rounded-full border-2", on ? "border-brand bg-brand text-white" : "border-border")}>
                    {on && <Check className="size-4" strokeWidth={3} />}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <Button variant="secondary" size="lg" className="mt-3" onClick={onNewCharacter}>
        <UserPlus aria-hidden className="size-5" /> Karakter baru
      </Button>
    </Sheet>
  );
}

/* ----------------------------------------------------------- message sheets */

export function MessageActions({
  open,
  onClose,
  message,
  senderName,
  canReply,
  onEdit,
  onTime,
  onReply,
  onReact,
  onSender,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  message: Message | undefined;
  senderName: string;
  canReply: boolean;
  onEdit: () => void;
  onTime: () => void;
  onReply: () => void;
  onReact: () => void;
  onSender: () => void;
  onDelete: () => void;
}) {
  const system = message?.kind === "system";
  const actions: Action[] = message
    ? [
        { label: message.kind === "voice" ? "Ubah durasi" : "Edit", icon: <Pencil />, onSelect: onEdit },
        { label: "Ganti waktu", icon: <Clock />, onSelect: onTime },
        ...(!system && canReply ? [{ label: "Balas", icon: <Reply />, onSelect: onReply }] : []),
        ...(!system ? [{ label: "Reaksi", icon: <SmilePlus />, onSelect: onReact }] : []),
        ...(!system ? [{ label: "Ganti pengirim", icon: <UserRound />, onSelect: onSender }] : []),
        { label: "Hapus pesan", icon: <Trash2 />, destructive: true, onSelect: onDelete, hint: "Bisa diurungkan selama 5 detik" },
      ]
    : [];
  return <ActionSheet open={open} onClose={onClose} title={system ? "Pesan sistem" : `Pesan dari ${senderName}`} description={message ? messageSummary(message) : undefined} actions={actions} />;
}

/** The text of a message (or a voice note's length). Mounted on open, so it starts from the message. */
function EditForm({ message, onSave, onClose }: { message: Message; onSave: (patch: Partial<Message>) => void; onClose: () => void }) {
  const id = useId();
  const [text, setText] = useState(message.text);
  const [sec, setSec] = useState(String(message.durationSec ?? 15));
  const voice = message.kind === "voice";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(voice ? { durationSec: Math.max(1, Math.min(3600, Number(sec) || 1)) } : { text });
        onClose();
      }}
    >
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium text-muted-foreground">
        {voice ? "Durasi (detik)" : message.kind === "text" ? "Isi pesan" : message.kind === "system" ? "Teks pesan sistem" : "Keterangan"}
      </label>
      {voice ? (
        <input id={id} type="number" inputMode="numeric" min={1} max={3600} value={sec} onChange={(e) => setSec(e.target.value)} className="min-h-12 w-full rounded-xl border bg-background px-3.5 text-[16px] outline-none focus:border-brand" />
      ) : (
        <textarea id={id} autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={4} className="lite-autosize min-h-28 w-full resize-none rounded-xl border bg-background px-3.5 py-3 text-[16px] leading-snug outline-none focus:border-brand" />
      )}
      <SheetFooter>
        <Button size="lg" type="submit">
          Simpan
        </Button>
      </SheetFooter>
    </form>
  );
}

export function MessageEditSheet({ open, onClose, message, onSave }: { open: boolean; onClose: () => void; message: Message | undefined; onSave: (patch: Partial<Message>) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={message?.kind === "voice" ? "Durasi pesan suara" : "Edit pesan"}>
      {message && <EditForm message={message} onSave={onSave} onClose={onClose} />}
    </Sheet>
  );
}

function TimeForm({ value, onSave, onClose }: { value: string; onSave: (t: string) => void; onClose: () => void }) {
  const id = useId();
  const [t, setT] = useState(value);
  const valid = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave(t);
        onClose();
      }}
    >
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium text-muted-foreground">
        Tanggal dan jam di cerita
      </label>
      <input id={id} type="datetime-local" step={60} value={t} onChange={(e) => setT(e.target.value.slice(0, 16))} className="min-h-12 w-full rounded-xl border bg-background px-3.5 text-[16px] outline-none focus:border-brand" />
      <p className="mt-2 text-[13px] text-muted-foreground">Urutan pesan tidak berubah; hanya jam yang tampil di bubble.</p>
      <SheetFooter>
        <Button size="lg" type="submit" disabled={!valid}>
          Simpan
        </Button>
      </SheetFooter>
    </form>
  );
}

export function TimeSheet({ open, onClose, value, onSave }: { open: boolean; onClose: () => void; value: string; onSave: (t: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Ganti waktu">
      <TimeForm value={value} onSave={onSave} onClose={onClose} />
    </Sheet>
  );
}

/** An emoji from someone in the chat; by default the other person (people rarely react to their own message). */
function ReactionForm({ project, message, participants, blockId }: { project: Project; message: Message; participants: string[]; blockId: string }) {
  const [who, setWho] = useState(participants.find((p) => p !== message.senderId) ?? participants[0]);
  const live = useWorkspaceStore((s) => s.projects[project.id]) ?? project;
  const current = live.chapters
    .flatMap((c) => c.scenes)
    .flatMap((s) => s.blocks)
    .flatMap((b) => ("messages" in b.data ? (b.data.messages as Message[]) : []))
    .find((m) => m.id === message.id);
  const mine = current?.reactions.find((r) => r.characterId === who)?.emoji;
  return (
    <>
      <fieldset>
        <legend className="mb-2 text-[14px] font-medium text-muted-foreground">Dari</legend>
        <div role="radiogroup" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {participants.map((id) => {
            const c = live.characters.find((x) => x.id === id);
            return (
              <button key={id} type="button" role="radio" aria-checked={id === who} onClick={() => setWho(id)} className={cn("min-h-11 shrink-0 rounded-full px-3.5 text-[15px] font-medium", id === who ? "bg-brand text-brand-foreground" : "bg-secondary")}>
                {c?.displayName ?? "Tanpa nama"}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {QUICK_EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={mine === e}
            aria-label={`Reaksi ${e}`}
            onClick={() => updateChat(blockId, (d) => {
              const m = d.messages.find((x) => x.id === message.id);
              if (m) toggleReaction(m, who, e);
            })}
            className={cn("flex h-14 items-center justify-center rounded-2xl text-[28px] active:scale-95", mine === e ? "bg-brand-soft ring-2 ring-brand" : "bg-secondary")}
          >
            {e}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">Ketuk emoji yang sama lagi untuk menghapus reaksi.</p>
    </>
  );
}

export function ReactionSheet({ open, onClose, project, message, participants, blockId }: { open: boolean; onClose: () => void; project: Project; message: Message | undefined; participants: string[]; blockId: string }) {
  return (
    <Sheet open={open} onClose={onClose} title="Reaksi">
      {message && <ReactionForm project={project} message={message} participants={participants} blockId={blockId} />}
    </Sheet>
  );
}

export function SenderSheet({ open, onClose, project, participants, value, onPick }: { open: boolean; onClose: () => void; project: Project; participants: string[]; value: string | undefined; onPick: (id: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Ganti pengirim">
      <ul role="radiogroup" className="divide-y overflow-hidden rounded-2xl border bg-surface">
        {participants.map((id) => {
          const c = project.characters.find((x) => x.id === id);
          return (
            <li key={id}>
              <button
                type="button"
                role="radio"
                aria-checked={id === value}
                onClick={() => {
                  onPick(id);
                  onClose();
                }}
                className={rowClass}
              >
                <Avatar name={c?.displayName ?? "?"} src={c && avatarSrc(project, c)} color={c?.color} size={36} />
                <span className="min-w-0 flex-1 truncate">{c?.displayName ?? "Tanpa nama"}</span>
                {id === value && <Check aria-hidden className="size-5 text-brand" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ------------------------------------------------------------- composer "+" */

/**
 * Foto, pesan suara, jeda, pesan sistem. Foto is a label on the file input, so the photo picker
 * opens straight from the tap (iOS refuses a picker opened later from code).
 */
export function AddSheet({
  open,
  onClose,
  senderName,
  onPhoto,
  onVoice,
  onGap,
  onSystem,
}: {
  open: boolean;
  onClose: () => void;
  senderName: string;
  onPhoto: (assetId: string) => void;
  onVoice: () => void;
  onGap: () => void;
  onSystem: () => void;
}) {
  const upload = useImageUpload();
  const run = (fn: () => void) => {
    onClose();
    setTimeout(() => whenSettled(fn), 0);
  };
  const pick = async (file: File | undefined) => {
    onClose();
    if (!file) return;
    const id = await upload(file, ["attachment"]);
    if (id) onPhoto(id);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Tambah ke chat" description={`Foto dan pesan suara dikirim oleh ${senderName}.`}>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-surface">
        <li>
          <label className={cn(rowClass, "cursor-pointer")}>
            <ImageIcon aria-hidden className="size-5" /> Foto dari galeri
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
        </li>
        <li>
          <button type="button" className={rowClass} onClick={() => run(onVoice)}>
            <Mic aria-hidden className="size-5" /> Pesan suara
          </button>
        </li>
        <li>
          <button type="button" className={rowClass} onClick={onGap}>
            <Clock aria-hidden className="size-5" />
            <span>
              Jeda waktu
              <span className="block text-[13px] text-muted-foreground">Pesan berikutnya muncul lebih lama kemudian</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className={rowClass} onClick={onSystem}>
            <Info aria-hidden className="size-5" />
            <span>
              Pesan sistem
              <span className="block text-[13px] text-muted-foreground">Mis. "Raka menambahkan Kinan"</span>
            </span>
          </button>
        </li>
      </ul>
    </Sheet>
  );
}

export function GapSheet({ open, onClose, value, onPick }: { open: boolean; onClose: () => void; value: number; onPick: (minutes: number) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Jeda waktu" description="Pesan berikutnya dikirim selama ini setelah pesan terakhir.">
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {GAPS.map((g) => (
          <button
            key={g.minutes}
            type="button"
            role="radio"
            aria-checked={g.minutes === value}
            onClick={() => {
              onPick(g.minutes);
              onClose();
            }}
            className={cn("min-h-13 rounded-2xl text-[16px] font-medium", g.minutes === value ? "bg-brand text-brand-foreground" : "bg-secondary")}
          >
            {g.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function SystemMessageSheet({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (text: string) => void }) {
  return <PromptSheet open={open} onClose={onClose} title="Pesan sistem" label="Teks di tengah chat" initial="" submitLabel="Tambah" maxLength={200} onSubmit={onSubmit} />;
}
