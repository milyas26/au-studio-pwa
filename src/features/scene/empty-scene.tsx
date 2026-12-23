import { tr } from "@/lib/ui-language";
import { Plus } from "lucide-react";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";

/** A scene without blocks, in Tulis. No button in the demo (no `onAdd`). */
export function EmptyScene({ onAdd }: { onAdd?: () => void }) {
  return (
    <EmptyState
      icon={<Plus className="size-7" />}
      title={tr("Scene ini masih kosong")}
      text={tr("Tambah chat atau narasi. Setiap blok jadi satu gambar saat diunduh.")}
      action={onAdd && <Button onClick={onAdd}>{tr("Tambah blok pertama")}</Button>}
    />
  );
}
