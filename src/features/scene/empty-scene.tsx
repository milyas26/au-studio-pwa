import { tr } from "@/lib/ui-language";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { blockTypeAppIcon } from "@/features/content-blocks/registry";

/** A scene without blocks, in Tulis. "Tambah blok" is right under it, in the bottom bar. */
export function EmptyScene() {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <div aria-hidden className="mb-4 flex gap-3">
        {(["whatsapp", "narration", "instagram-post"] as const).map((t) => (
          <AppIcon key={t} app={blockTypeAppIcon[t]} size={52} />
        ))}
      </div>
      <h2 className="text-title font-bold">{tr("Mulai dari satu blok")}</h2>
      <p className="mt-1.5 max-w-72 text-lead text-muted-foreground">{tr("Tambah chat, narasi, atau post. Setiap blok jadi satu gambar saat diunduh.")}</p>
    </div>
  );
}
