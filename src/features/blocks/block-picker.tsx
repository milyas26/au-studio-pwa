import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { blockRegistry } from "@/features/content-blocks/registry";
import { blockFamilyLabels, blockFamilyOf, type BlockFamilyId } from "@/features/content-blocks/families";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { blockTypeAppIcon } from "@/features/content-blocks/registry";
import type { StoryBlockType } from "@/types/story";
import { Sheet } from "~/ui/sheet";
import { LITE_BLOCK_TYPES } from "./supported";
import { recentBlockTypes } from "./recent";

function TypeButton({ type, onPick }: { type: StoryBlockType; onPick: (t: StoryBlockType) => void }) {
  const def = blockRegistry[type];
  return (
    <li>
      <button type="button" onClick={() => onPick(type)} className="flex min-h-15 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left active:bg-accent">
        <AppIcon app={blockTypeAppIcon[type]} size={40} className="shrink-0" />
        <span className="min-w-0">
          <span className="block text-[16px] font-medium">{def.label}</span>
          <span className="block truncate text-[14px] text-muted-foreground">{def.description}</span>
        </span>
      </button>
    </li>
  );
}

/**
 * Tambah blok (Lite 12): search, the six last used, then the types by editor family. Only the
 * types Lite can edit are offered; the rest are made in the studio.
 */
export function BlockPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (type: StoryBlockType) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Tambah blok" className="h-[85%]">
      <PickerBody onPick={onPick} />
    </Sheet>
  );
}

function PickerBody({ onPick }: { onPick: (type: StoryBlockType) => void }) {
  const [query, setQuery] = useState("");
  const recent = useMemo(() => recentBlockTypes().filter((t) => LITE_BLOCK_TYPES.includes(t)), []);
  const q = query.trim().toLowerCase();
  const matches = (t: StoryBlockType) => !q || `${blockRegistry[t].label} ${blockRegistry[t].description}`.toLowerCase().includes(q);

  const families = useMemo(() => {
    const byFamily = new Map<BlockFamilyId, StoryBlockType[]>();
    for (const t of LITE_BLOCK_TYPES) {
      const f = blockFamilyOf[t];
      byFamily.set(f, [...(byFamily.get(f) ?? []), t]);
    }
    return [...byFamily.entries()];
  }, []);

  const found = families.map(([f, types]) => [f, types.filter(matches)] as const).filter(([, types]) => types.length);

  return (
    <div className="space-y-4 pt-1">
      <label className="relative block">
        <span className="sr-only">Cari jenis blok</span>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari: chat, narasi, WhatsApp…"
          enterKeyHint="search"
          className="min-h-11 w-full rounded-xl bg-secondary pr-3 pl-9.5 text-[16px] outline-none focus:ring-2 focus:ring-brand"
        />
      </label>
      {!q && recent.length > 0 && (
        <section aria-labelledby="picker-recent">
          <h3 id="picker-recent" className="px-2 pb-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
            Terakhir dipakai
          </h3>
          <ul>
            {recent.map((t) => (
              <TypeButton key={t} type={t} onPick={onPick} />
            ))}
          </ul>
        </section>
      )}
      {found.map(([family, types]) => (
        <section key={family} aria-labelledby={`picker-${family}`}>
          <h3 id={`picker-${family}`} className="px-2 pb-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
            {blockFamilyLabels[family]}
          </h3>
          <ul>
            {types.map((t) => (
              <TypeButton key={t} type={t} onPick={onPick} />
            ))}
          </ul>
        </section>
      ))}
      {found.length === 0 && <p className="px-2 py-6 text-center text-[15px] text-muted-foreground">Tidak ada jenis blok "{query}" di versi Lite. Jenis lain bisa dibuat di studio desktop.</p>}
      <p className="px-2 pb-2 text-[13px] text-muted-foreground">Versi Lite memuat narasi, chat, post sosial, notifikasi, dan layar kunci. Jenis lain dibuat di studio desktop.</p>
    </div>
  );
}
