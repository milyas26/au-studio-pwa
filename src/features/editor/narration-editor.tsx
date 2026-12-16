import { useId } from "react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { NarrationData, StoryBlock } from "@/types/story";
import { cn } from "~/lib/cn";

type NarrationBlock = Extract<StoryBlock, { type: "narration" }>;

const STYLES: { id: NarrationData["style"]; label: string; placeholder: string }[] = [
  { id: "narration", label: "Narasi", placeholder: "Tulis narasi…" },
  { id: "time-skip", label: "Lompatan waktu", placeholder: "Contoh: Tiga hari kemudian" },
  { id: "author-note", label: "Catatan penulis", placeholder: "Pesan untuk pembaca…" },
];

/** Same faces as the phone screen, so the text looks here roughly as it will in the PNG. */
const FONT: Record<NonNullable<NarrationData["font"]>, string> = { serif: "font-serif", sans: "font-sans", mono: "font-mono" };

/**
 * Editor narasi (Lite 14): the style and the text, nothing else. Font, size, alignment and
 * background (Advanced in the studio) are not shown and never written, so whatever the studio
 * set stays as it was. Every keystroke goes to the store; lib/autosave saves after a pause.
 */
export function NarrationEditor({ block, readOnly }: { block: NarrationBlock; readOnly: boolean }) {
  const textId = useId();
  const countId = useId();
  const d = block.data;
  const style = STYLES.find((s) => s.id === d.style) ?? STYLES[0];
  const update = (recipe: (data: NarrationData) => void) =>
    useWorkspaceStore.getState().updateBlock(block.id, (b) => {
      if (b.type === "narration") recipe(b.data);
    });

  return (
    <main className="flex flex-1 flex-col px-4 pt-2 pb-[calc(16px+var(--safe-bottom)+var(--keyboard))]">
      <div role="radiogroup" aria-label="Gaya narasi" className="flex rounded-xl bg-secondary p-0.5">
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={d.style === s.id}
            disabled={readOnly}
            onClick={() => update((x) => void (x.style = s.id))}
            className={cn(
              "min-h-11 flex-1 rounded-[10px] px-1 text-[14px] font-medium leading-tight",
              d.style === s.id ? "bg-surface text-foreground shadow-soft" : "text-muted-foreground",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <label htmlFor={textId} className="sr-only">
        Teks {style.label.toLowerCase()}
      </label>
      <textarea
        id={textId}
        aria-describedby={countId}
        value={d.text}
        readOnly={readOnly}
        placeholder={style.placeholder}
        autoFocus={!readOnly && !d.text}
        onChange={(e) => update((x) => void (x.text = e.target.value))}
        className={cn(
          "lite-autosize mt-4 min-h-[40vh] w-full flex-1 resize-none bg-transparent text-[17px] leading-relaxed outline-none placeholder:text-muted-foreground/70",
          FONT[d.font ?? "serif"],
        )}
      />
      <p id={countId} aria-live="off" className="mt-2 text-right text-[13px] text-muted-foreground tabular-nums">
        {d.text.length.toLocaleString("id-ID")} karakter
      </p>
    </main>
  );
}
