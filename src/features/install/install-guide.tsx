import { tr } from "@/lib/ui-language";
import type { ReactNode } from "react";
import { Share, SquarePlus } from "lucide-react";
import { create } from "zustand";
import { lazyWhenOpen } from "~/ui/lazy-when-open";

const Sheet = lazyWhenOpen(() => import("~/ui/sheet").then((m) => m.Sheet));

const useGuide = create<{ open: boolean }>(() => ({ open: false }));

/** iPhone and iPad have no install dialog: this shows the two steps in the browser's own menu. */
export const openInstallGuide = () => useGuide.setState({ open: true });

function Step({ n, icon, title, text }: { n: number; icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl border bg-surface p-3.5">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand [&>svg]:size-6">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-body font-semibold">
          {n}. {title}
        </span>
        <span className="mt-0.5 block text-note text-muted-foreground">{text}</span>
      </span>
    </li>
  );
}

/** Mounted once (main.tsx). */
export function InstallGuideHost() {
  const open = useGuide((s) => s.open);
  return (
    <Sheet open={open} onClose={() => useGuide.setState({ open: false })} title={tr("Pasang di layar utama")} description={tr("AU Studio lalu terbuka langsung dari ikonnya, tanpa cari tab browser.")}>
      <ol className="space-y-2 pt-2">
        <Step n={1} icon={<Share />} title={tr("Ketuk ikon Bagikan di browser")} text={tr("Ikon milik browser, bukan tombol Bagikan di AU Studio. Letaknya di dekat alamat situs. Belum terlihat? Buka menu ⋯ dulu.")} />
        <Step n={2} icon={<SquarePlus />} title={tr("Pilih “Tambah ke Layar Utama”")} text={tr("Gulir ke bawah kalau belum terlihat, lalu ketuk Tambah.")} />
      </ol>
      <p className="pt-3 text-caption text-muted-foreground">{tr("Saat pertama dibuka dari ikon, masuk lagi dengan akun yang sama. Simpan dulu tulisanmu di sini supaya ikut terbawa.")}</p>
    </Sheet>
  );
}
