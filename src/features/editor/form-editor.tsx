import { useId, type ReactNode } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { useImageUpload } from "@/features/assets/use-image-upload";
import { createId } from "@/lib/id";
import { addMinutes } from "@/lib/story-time";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project, SimAppId, StoryBlock, StoryBlockType } from "@/types/story";
import { cn } from "~/lib/cn";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";

/**
 * Editor formulir (Lite 30, Lite 31): the Simple fields of social posts and phone-system blocks,
 * one list per type. A field Lite doesn't list is never written, so what the studio set (polls,
 * comments, quotes, layouts, Advanced) stays as it was.
 */
type Field =
  | { kind: "author"; key: string; label: string }
  | { kind: "text" | "textarea"; key: string; label: string; placeholder?: string }
  | { kind: "number"; key: string; label: string }
  | { kind: "photos"; key: string; label: string; max: number; tag: string }
  | { kind: "photo"; key: string; label: string; tag: string }
  | { kind: "time"; key: string; label: string }
  | { kind: "app"; key: string; label: string }
  | { kind: "notifications"; key: string; label: string };

export const FORM_FIELDS: Partial<Record<StoryBlockType, Field[]>> = {
  "instagram-post": [
    { kind: "author", key: "authorId", label: "Akun" },
    { kind: "photos", key: "imageAssetIds", label: "Foto", max: 10, tag: "post" },
    { kind: "textarea", key: "caption", label: "Caption", placeholder: "Tulis caption…" },
    { kind: "text", key: "location", label: "Lokasi", placeholder: "Opsional" },
    { kind: "number", key: "likes", label: "Suka" },
    { kind: "time", key: "time", label: "Waktu" },
  ],
  tweet: [
    { kind: "author", key: "authorId", label: "Akun" },
    { kind: "textarea", key: "text", label: "Tweet", placeholder: "Apa yang terjadi?" },
    { kind: "photos", key: "mediaAssetIds", label: "Foto", max: 4, tag: "post" },
    { kind: "number", key: "replies", label: "Balasan" },
    { kind: "number", key: "retweets", label: "Repost" },
    { kind: "number", key: "likes", label: "Suka" },
    { kind: "number", key: "views", label: "Tayangan" },
    { kind: "time", key: "time", label: "Waktu" },
  ],
  "threads-post": [
    { kind: "author", key: "authorId", label: "Akun" },
    { kind: "textarea", key: "text", label: "Thread", placeholder: "Mulai thread…" },
    { kind: "photos", key: "mediaAssetIds", label: "Foto", max: 10, tag: "post" },
    { kind: "number", key: "replies", label: "Balasan" },
    { kind: "number", key: "reposts", label: "Repost" },
    { kind: "number", key: "likes", label: "Suka" },
    { kind: "time", key: "time", label: "Waktu" },
  ],
  "tiktok-video": [
    { kind: "author", key: "authorId", label: "Akun" },
    { kind: "photo", key: "coverAssetId", label: "Sampul video", tag: "post" },
    { kind: "textarea", key: "caption", label: "Caption", placeholder: "Tulis caption…" },
    { kind: "text", key: "sound", label: "Suara", placeholder: "mis. suara asli - dara" },
    { kind: "number", key: "likes", label: "Suka" },
    { kind: "number", key: "commentCount", label: "Komentar" },
    { kind: "number", key: "saves", label: "Disimpan" },
    { kind: "number", key: "shares", label: "Dibagikan" },
    { kind: "time", key: "time", label: "Waktu" },
  ],
  notification: [
    { kind: "app", key: "app", label: "Aplikasi" },
    { kind: "text", key: "title", label: "Judul", placeholder: "mis. Kak Raka" },
    { kind: "textarea", key: "body", label: "Isi", placeholder: "Isi notifikasi…" },
    { kind: "time", key: "time", label: "Waktu" },
  ],
  "lock-screen": [
    { kind: "time", key: "time", label: "Jam di layar kunci" },
    { kind: "photo", key: "wallpaperAssetId", label: "Wallpaper", tag: "wallpaper" },
    { kind: "notifications", key: "notifications", label: "Notifikasi" },
  ],
};

/** Apps a notification can come from in Lite: the ones stories use most. */
const NOTIFY_APPS: SimAppId[] = ["whatsapp", "messages", "instagram", "x", "tiktok", "threads", "telegram", "line", "gmail", "phone", "snapchat", "discord"];
const APP_NAMES: Partial<Record<SimAppId, string>> = {
  whatsapp: "WhatsApp",
  messages: "Pesan",
  instagram: "Instagram",
  x: "X",
  tiktok: "TikTok",
  threads: "Threads",
  telegram: "Telegram",
  line: "LINE",
  gmail: "Gmail",
  phone: "Telepon",
  snapchat: "Snapchat",
  discord: "Discord",
};

type Data = Record<string, unknown>;
const input = "min-h-12 w-full rounded-xl border bg-surface px-3.5 text-[16px] outline-none focus:border-brand disabled:opacity-60";

function Row({ label, htmlFor, children, as = "div" }: { label: string; htmlFor?: string; children: ReactNode; as?: "div" | "fieldset" }) {
  const Box = as;
  const Label = as === "fieldset" ? "legend" : "label";
  return (
    <Box className="min-w-0">
      <Label htmlFor={htmlFor} className="mb-1.5 block text-[14px] font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
    </Box>
  );
}

function AppChips({ value, onChange, disabled }: { value: string; onChange: (a: SimAppId) => void; disabled: boolean }) {
  return (
    <div role="radiogroup" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {NOTIFY_APPS.map((a) => (
        <button
          key={a}
          type="button"
          role="radio"
          aria-checked={value === a}
          disabled={disabled}
          onClick={() => onChange(a)}
          className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-[15px]", value === a ? "border-brand bg-brand-soft font-semibold" : "bg-surface")}
        >
          <AppIcon app={a} size={26} />
          {APP_NAMES[a]}
        </button>
      ))}
    </div>
  );
}

export function FormEditor({ project, block, readOnly }: { project: Project; block: StoryBlock; readOnly: boolean }) {
  const fields = FORM_FIELDS[block.type] ?? [];
  const data = block.data as unknown as Data;
  const base = useId();
  const upload = useImageUpload();
  const set = (key: string, value: unknown) =>
    useWorkspaceStore.getState().updateBlock(block.id, (b) => {
      const d = b.data as unknown as Data;
      if (value === undefined) delete d[key];
      else d[key] = value;
    });
  const edit = (recipe: (d: Data) => void) => useWorkspaceStore.getState().updateBlock(block.id, (b) => recipe(b.data as unknown as Data));
  const assetSrc = (id: unknown) => (typeof id === "string" ? project.assets.find((a) => a.id === id)?.src : undefined);
  // A chat or call notification takes its name and picture from the chat (set in the studio).
  const linked = block.type === "notification" && (data.kind === "chat" || data.kind === "call");

  return (
    <main className="flex flex-col gap-5 px-4 pt-2 pb-[calc(24px+var(--safe-bottom)+var(--keyboard))]">
      {fields.map((f) => {
        const id = `${base}-${f.key}`;
        const value = data[f.key];
        switch (f.kind) {
          case "author":
            return (
              <Row key={f.key} label={f.label} as="fieldset">
                <div role="radiogroup" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                  {project.characters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={value === c.id}
                      disabled={readOnly}
                      onClick={() => set(f.key, c.id)}
                      className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-[15px]", value === c.id ? "border-brand bg-brand-soft font-semibold" : "bg-surface")}
                    >
                      <Avatar name={c.displayName} src={avatarSrc(project, c)} color={c.color} size={32} />
                      {c.displayName}
                    </button>
                  ))}
                </div>
                {project.characters.length === 0 && <p className="text-[14px] text-muted-foreground">Belum ada karakter. Tambah di tab Karakter.</p>}
              </Row>
            );
          case "text":
            if (linked && f.key === "title") return null;
            return (
              <Row key={f.key} label={f.label} htmlFor={id}>
                <input id={id} className={input} value={typeof value === "string" ? value : ""} placeholder={f.placeholder} readOnly={readOnly} onChange={(e) => set(f.key, e.target.value)} />
              </Row>
            );
          case "textarea":
            return (
              <Row key={f.key} label={f.label} htmlFor={id}>
                <textarea
                  id={id}
                  rows={3}
                  className={cn(input, "lite-autosize min-h-24 resize-none py-3 leading-snug")}
                  value={typeof value === "string" ? value : ""}
                  placeholder={f.placeholder}
                  readOnly={readOnly}
                  onChange={(e) => set(f.key, e.target.value)}
                />
              </Row>
            );
          case "number":
            return null; // drawn together below, two per row
          case "time":
            return (
              <Row key={f.key} label={f.label} htmlFor={id}>
                <input
                  id={id}
                  type="datetime-local"
                  className={input}
                  value={typeof value === "string" ? value : ""}
                  readOnly={readOnly}
                  onChange={(e) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(e.target.value) && set(f.key, e.target.value.slice(0, 16))}
                />
              </Row>
            );
          case "app":
            if (linked) return <p key={f.key} className="rounded-2xl bg-secondary px-3.5 py-3 text-[14px]">Notifikasi ini terhubung ke chat atau panggilan dari studio: nama dan fotonya ikut chat itu. Isi dan waktunya bisa diubah di sini.</p>;
            return (
              <Row key={f.key} label={f.label} as="fieldset">
                <AppChips value={String(value ?? "")} onChange={(a) => set(f.key, a)} disabled={readOnly} />
              </Row>
            );
          case "photo":
          case "photos": {
            const ids = f.kind === "photos" ? ((value as string[] | undefined) ?? []) : value ? [value as string] : [];
            const room = f.kind === "photos" ? f.max - ids.length : ids.length ? 0 : 1;
            return (
              <Row key={f.key} label={f.label} as="fieldset">
                <div className="flex flex-wrap gap-2">
                  {ids.map((aid, i) => (
                    <div key={`${aid}-${i}`} className="relative size-24 overflow-hidden rounded-xl bg-secondary">
                      {assetSrc(aid) && <img src={assetSrc(aid)} alt="" className="size-full object-cover" />}
                      {!readOnly && (
                        <button
                          type="button"
                          aria-label={`Hapus foto ${i + 1}`}
                          onClick={() => (f.kind === "photos" ? set(f.key, ids.filter((_, j) => j !== i)) : set(f.key, undefined))}
                          className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-black/60 text-white"
                        >
                          <X aria-hidden className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  {!readOnly && room > 0 && (
                    <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-[13px] text-muted-foreground active:bg-accent">
                      <ImagePlus aria-hidden className="size-6" />
                      {ids.length ? "Tambah" : "Pilih foto"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple={f.kind === "photos"}
                        className="sr-only"
                        onChange={async (e) => {
                          const files = [...(e.target.files ?? [])].slice(0, room);
                          e.target.value = "";
                          const added: string[] = [];
                          for (const file of files) {
                            const aid = await upload(file, [f.tag]);
                            if (aid) added.push(aid);
                          }
                          if (!added.length) return;
                          if (f.kind === "photos") edit((d) => void (d[f.key] = [...((d[f.key] as string[] | undefined) ?? []), ...added]));
                          else set(f.key, added[0]);
                        }}
                      />
                    </label>
                  )}
                </div>
              </Row>
            );
          }
          case "notifications": {
            const list = (value as { id: string; app: SimAppId; title: string; body: string; time: string }[] | undefined) ?? [];
            const item = (i: number, recipe: (n: Data) => void) =>
              edit((d) => {
                const n = (d.notifications as Data[])[i];
                if (n) recipe(n);
              });
            return (
              <Row key={f.key} label={`${f.label} (${list.length})`} as="fieldset">
                <ul className="flex flex-col gap-3">
                  {list.map((n, i) => (
                    <li key={n.id} className="flex flex-col gap-2.5 rounded-2xl border bg-surface p-3">
                      <AppChips value={n.app} onChange={(a) => item(i, (x) => void (x.app = a))} disabled={readOnly} />
                      <label className="sr-only" htmlFor={`${id}-${n.id}-t`}>
                        Judul notifikasi {i + 1}
                      </label>
                      <input id={`${id}-${n.id}-t`} className={input} value={n.title} placeholder="Judul, mis. Kak Raka" readOnly={readOnly} onChange={(e) => item(i, (x) => void (x.title = e.target.value))} />
                      <label className="sr-only" htmlFor={`${id}-${n.id}-b`}>
                        Isi notifikasi {i + 1}
                      </label>
                      <input id={`${id}-${n.id}-b`} className={input} value={n.body} placeholder="Isi notifikasi" readOnly={readOnly} onChange={(e) => item(i, (x) => void (x.body = e.target.value))} />
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => edit((d) => void (d.notifications as Data[]).splice(i, 1))}
                          className="flex min-h-11 items-center gap-2 self-start rounded-lg px-1 text-[15px] text-destructive active:opacity-60"
                        >
                          <Trash2 aria-hidden className="size-4" /> Hapus notifikasi
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      edit(
                        (d) =>
                          void (d.notifications as Data[]).push({
                            id: createId("itm"),
                            app: "whatsapp",
                            title: "",
                            body: "",
                            // Like the studio: each one a minute before the one above it.
                            time: addMinutes((list.at(-1)?.time ?? (d.time as string)) || (d.time as string), -1),
                          }),
                      )
                    }
                    className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-secondary text-[16px] font-semibold active:bg-accent"
                  >
                    <Plus aria-hidden className="size-5" /> Tambah notifikasi
                  </button>
                )}
              </Row>
            );
          }
        }
      })}
      <NumberGrid fields={fields} data={data} readOnly={readOnly} base={base} set={set} />
    </main>
  );
}

/** The counts (likes, reposts…), two per row, after the content. */
function NumberGrid({ fields, data, readOnly, base, set }: { fields: Field[]; data: Data; readOnly: boolean; base: string; set: (k: string, v: unknown) => void }) {
  const numbers = fields.filter((f) => f.kind === "number");
  if (!numbers.length) return null;
  return (
    <fieldset>
      <legend className="mb-1.5 block text-[14px] font-medium text-muted-foreground">Angka</legend>
      <div className="grid grid-cols-2 gap-3">
        {numbers.map((f) => {
          const id = `${base}-${f.key}`;
          const v = data[f.key];
          return (
            <div key={f.key}>
              <label htmlFor={id} className="mb-1 block text-[13px] text-muted-foreground">
                {f.label}
              </label>
              <input
                id={id}
                inputMode="numeric"
                className={input}
                value={typeof v === "number" ? String(v) : ""}
                placeholder="0"
                readOnly={readOnly}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                  set(f.key, digits ? Number(digits) : f.key === "commentCount" ? undefined : 0);
                }}
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
