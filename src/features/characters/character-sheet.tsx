import { tr } from "@/lib/ui-language";
import { colorLabel } from "@/lib/color-name";
import { RadioGroup } from "@/components/ui/radio-group";
import { useId, useRef, useState } from "react";
import { Camera, Check } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { useImageUpload } from "@/features/assets/use-image-upload";
import type { Character, Project } from "@/types/story";
import { haptic } from "~/platform";
import { cn } from "~/lib/cn";
import { Sheet, SheetFooter } from "~/ui/sheet";
import { Button } from "~/ui/button";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc, CHARACTER_COLORS } from "./avatar-src";

/**
 * Karakter cepat (Lite 17): name, picture, colour. Enough for a chat, since every message is
 * sent by a character. Accounts, relationships and the full profile stay in the studio, and
 * editing here never touches them.
 */
interface CharacterSheetProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  /** Editing this one; none: a new character. */
  character?: Character;
  onSaved?: (characterId: string) => void;
  /** Instead of "Karakter baru": who it is for ("Lawan chat"). */
  title?: string;
}

export function CharacterSheet({ open, onClose, title, ...rest }: CharacterSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title ?? (rest.character ? tr("Ubah karakter") : tr("Karakter baru"))}>
      <CharacterForm onClose={onClose} {...rest} />
    </Sheet>
  );
}

/** Mounted each time the sheet opens, so it starts from the character (or a fresh one). */
function CharacterForm({ onClose, project, character, onSaved }: Omit<CharacterSheetProps, "open" | "title">) {
  const nameId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useImageUpload();
  const [name, setName] = useState(character?.displayName || character?.name || "");
  const [color, setColor] = useState(character?.color ?? CHARACTER_COLORS[project.characters.length % CHARACTER_COLORS.length]);
  const [assetId, setAssetId] = useState<string | undefined>(character?.avatarAssetId);
  const [busy, setBusy] = useState(false);

  const src = avatarSrc(useWorkspaceStore.getState().projects[project.id] ?? project, { avatarAssetId: assetId });
  const trimmed = name.trim();

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const id = await upload(file, ["avatar"]);
    setBusy(false);
    if (id) setAssetId(id);
  };

  const save = () => {
    if (!trimmed) return;
    const store = useWorkspaceStore.getState();
    let id = character?.id;
    if (character) {
      store.updateCharacter(character.id, (c) => {
        // The studio keeps a full name and a display name; Lite edits both as one.
        if (c.displayName === c.name) c.name = trimmed;
        c.displayName = trimmed;
        c.color = color;
        c.avatarAssetId = assetId;
      });
    } else {
      id = store.addCharacter({ name: trimmed, displayName: trimmed, color, avatarAssetId: assetId });
      if (!id) return;
    }
    haptic("success");
    toast.success(character ? tr("Karakter disimpan") : tr("$0 ditambahkan", trimmed));
    onClose();
    if (id) onSaved?.(id);
  };

  return (
      <form
        className="space-y-5 pt-1"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative shrink-0 rounded-full active:opacity-70"
            aria-label={src ? tr("Ganti foto karakter") : tr("Pilih foto karakter")}
            disabled={busy}
          >
            <Avatar name={trimmed || "?"} src={src} color={color} size={60} />
            <span aria-hidden className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-brand text-brand-foreground">
              <Camera className="size-3.5" />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <label htmlFor={nameId} className="mb-1 block text-caption font-medium text-muted-foreground">
              {tr("Nama")}
            </label>
            <input
              id={nameId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr("mis. Raka")}
              maxLength={60}
              autoComplete="off"
              enterKeyHint="done"
              className="min-h-11 w-full rounded-xl border bg-background px-3.5 text-body outline-none focus:border-brand"
            />
          </div>
        </div>
        {src && (
          <Button variant="plain" className="-mt-2 px-0" onClick={() => setAssetId(undefined)}>
            {tr("Hapus foto, pakai inisial")}
          </Button>
        )}
        <fieldset>
          <legend className="mb-2 text-caption font-medium text-muted-foreground">{tr("Warna (dipakai bila tanpa foto)")}</legend>
          <RadioGroup aria-label={tr("Warna")} className="flex flex-wrap gap-2.5">
            {CHARACTER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === color}
                aria-label={colorLabel(c)}
                onClick={() => setColor(c)}
                style={{ background: c }}
                className={cn("flex size-11 items-center justify-center rounded-full text-white", c === color && "ring-2 ring-foreground ring-offset-2 ring-offset-surface")}
              >
                {c === color && <Check aria-hidden className="size-5" />}
              </button>
            ))}
          </RadioGroup>
        </fieldset>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
        <SheetFooter>
          <Button size="lg" type="submit" disabled={!trimmed || busy}>
            {character ? tr("Simpan") : tr("Tambah karakter")}
          </Button>
        </SheetFooter>
      </form>
  );
}
