import { tr } from "@/lib/ui-language";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { blockRegistry } from "@/features/content-blocks/registry";
import { blockMatchesQuery } from "@/features/content-blocks/block-keywords";
import { blockFamilyLabels, blockFamilyOf, type BlockFamilyId } from "@/features/content-blocks/families";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { AppIconStack } from "@/components/app-icon/AppIconStack";
import type { AppIconId } from "@/components/app-icon/app-icon-ids";
import { blockTypeAppIcon, blockTypeApps } from "@/features/content-blocks/registry";
import type { StoryBlockType } from "@/types/story";
import { Sheet } from "~/ui/sheet";
import { LITE_BLOCK_TYPES } from "./supported";
import { recentBlockTypes } from "./recent";

/** One icon that stands for two brands: the project's choice, not the block's, so blockTypeApps leaves them out. */
const BRANDS: Partial<Record<AppIconId, AppIconId[]>> = { ride: ["gojek", "grab"], dating: ["bumble", "tinder"] };

/** Every app the type works in, as the studio's stack of small icons; one app keeps its own icon. */
function TypeIcon({ type }: { type: StoryBlockType }) {
  const icon = blockTypeAppIcon[type];
  const apps = blockTypeApps[type] ?? BRANDS[icon];
  // The label under it names the type; the list of apps would only make it longer to hear.
  return <span aria-hidden className="flex shrink-0">{apps ? <AppIconStack apps={apps} size={52} /> : <AppIcon app={icon} size={52} />}</span>;
}

/** An app's icon with its name under it. Four in a row; fewer when the phone's text is large. */
function TypeGrid({ types, onPick }: { types: readonly StoryBlockType[]; onPick: (t: StoryBlockType) => void }) {
  return (
    <ul className="-mx-2 grid grid-cols-[repeat(auto-fill,minmax(max(4rem,22%),1fr))] gap-x-1.5 gap-y-1">
      {types.map((t) => (
        <li key={t}>
          <button type="button" onClick={() => onPick(t)} className="flex size-full flex-col items-center gap-1.5 rounded-xl px-0.5 py-2 active:bg-accent">
            <TypeIcon type={t} />
            <span className="line-clamp-2 max-w-full text-center text-caption leading-tight font-medium break-words hyphens-auto">{blockRegistry[t].label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const heading = "pb-1 text-body font-semibold text-muted-foreground";

/** Tambah blok (Lite 12): search, the four last used, then every type by editor family, as in the studio. */
export function BlockPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (type: StoryBlockType) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={tr("Tambah blok")} className="h-[85%]">
      <PickerBody onPick={onPick} />
    </Sheet>
  );
}

function PickerBody({ onPick }: { onPick: (type: StoryBlockType) => void }) {
  const [query, setQuery] = useState("");
  const recent = useMemo(() => recentBlockTypes().filter((t) => LITE_BLOCK_TYPES.includes(t)).slice(0, 4), []);
  const q = query.trim().toLowerCase();
  const matches = (t: StoryBlockType) => blockMatchesQuery(t, blockRegistry[t].label, blockRegistry[t].description, q);

  const families = useMemo(() => {
    const byFamily = new Map<BlockFamilyId, StoryBlockType[]>();
    for (const t of LITE_BLOCK_TYPES) {
      const f = blockFamilyOf[t];
      byFamily.set(f, [...(byFamily.get(f) ?? []), t]);
    }
    // The order the tutorial lists them in: chat, then social, narration last.
    return (Object.keys(blockFamilyLabels) as BlockFamilyId[]).flatMap((f) => (byFamily.has(f) ? [[f, byFamily.get(f)!] as const] : []));
  }, []);

  const found = families.map(([f, types]) => [f, types.filter(matches)] as const).filter(([, types]) => types.length);

  return (
    <div className="space-y-4">
      {/* Stays at the top of the sheet's scroll area while the list moves under it. */}
      <div className="sticky top-0 z-10 -mx-4 mb-2! bg-surface px-4 pt-1 pb-2">
      <label className="relative block">
        <span className="sr-only">{tr("Cari jenis blok")}</span>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr("Cari: chat, narasi, WhatsApp")}
          enterKeyHint="search"
          className="min-h-11 w-full rounded-xl bg-secondary pr-3 pl-10 text-lead outline-none focus:ring-2 focus:ring-brand"
        />
      </label>
      </div>
      {!q && recent.length > 0 && (
        <section aria-labelledby="picker-recent">
          <h3 id="picker-recent" className={heading}>
            {tr("Terakhir dipakai")}
          </h3>
          <TypeGrid types={recent} onPick={onPick} />
        </section>
      )}
      {found.map(([family, types]) => (
        <section key={family} aria-labelledby={`picker-${family}`}>
          <h3 id={`picker-${family}`} className={heading}>
            {blockFamilyLabels[family]}
          </h3>
          <TypeGrid types={types} onPick={onPick} />
        </section>
      ))}
      {found.length === 0 && <p className="py-6 text-center text-body text-muted-foreground">{tr("Tidak ada jenis blok \"")}{query}".</p>}
    </div>
  );
}
