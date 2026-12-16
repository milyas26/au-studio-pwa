# Lanjutan: AU Studio Lite (mobile-pwa)

Kerjakan tiket di https://github.com/users/milyas26/projects/6 ([Lite 01..31]) satu per satu secara detail, sampai selesai. Bahasa ke user: Indonesia santai ("gua/lu"). Spesifikasi: Claude Doc https://claude.ai/artifact/6PgS2dNVXvCB23dbBTBFN1 dan `documents/AU-Studio-Product-Alignment-and-P0.md` v2.3 (PD-10, PD-13..PD-19).

## Keputusan user
- Lite = PWA di folder `mobile-pwa/` (project Vite sendiri, bukan entry kedua di app/), domain go.hubbit.city, fase 1 mulai 16 Des 2026.
- Membuat workspace di Lite wajib login (PD-14). Toggle Tulis/Lihat hanya di Lite (PD-15). Tidak ada Preview bab/scene, unduh hanya per blok satu PNG (PD-16). Versi Lite: fitur krusial saja, ringan, clean, aksesibel (PD-17). PD-18 diputuskan 16 Des 2026: Lite tetap PWA, tanpa app native (Lite 25–28 tidak dikerjakan). PD-19 ikut PD-18: tanpa Sign in with Apple (Lite 24 tidak dikerjakan).
- Jangan deploy produksi, jangan commit, kecuali diminta. Jangan masukkan kredensial Google.

## Arsitektur (baca mobile-pwa/README.md)
- `@/` = `../app/src` (store, tipe, sync, akun, registry blok, simulator dipakai ulang). `~/` = `mobile-pwa/src`.
- Plugin `studio-overrides` di vite.config.ts mengganti `app/src/lib/firebase.ts` dengan `src/platform/firebase.ts` berdasarkan path asli (api.ts impor relatif). `resolve.dedupe` untuk paket bersama.
- Store studio bekerja pada "active project": layar pakai `useWorkspace(projectId)` (features/workspace/use-workspace.ts). Lite autosave (`src/lib/autosave.ts`) memanggil `saveDraft`.
- Semua fitur browser/native lewat `src/platform` (ESLint menegakkan). Sheet = `<dialog>` (`ui/sheet.tsx`); setiap sheet menambah entri history (`openLayer` di lib/router.ts) supaya tombol back menutup sheet. Form di sheet di-mount saat buka (tanpa setState di effect; footer pakai `SheetFooter`).
- Aksi di ActionSheet jalan lewat `whenSettled`.
- Dev: `npm run dev` port 3200 (proxy /api ke API lokal :3002). Preview build port 3201, worker lokal 3202. Entri `.claude/launch.json`: lite, lite-preview, lite-worker.
- Cek: `npx tsc --noEmit && npx eslint . && npm test && npm run build` (build gagal bila JS awal > 200 KB gzip / CSS > 25 KB, scripts/check-budget.mjs). Baseline JS awal 188 KB, Lighthouse LCP 2,6 s.

## Uji tanpa login
Di browser pane (viewport mobile 375x812), ambil modul store:
`const url=n=>performance.getEntriesByType("resource").map(e=>e.name).find(x=>x.includes(n)); const ws=await import(url("stores/workspace-store.ts"));`
Workspace uji "Salah Kirim" sudah ada (dibuat `ws.useWorkspaceStore.getState().createFromTemplate("salah-kirim")`, batas tamu 1 workspace/5 blok). Login, sync nyata, konflik nyata, hapus akun: diuji user di Lite 23.

## Tiket
Helper: `python3 mobile-pwa/scripts/tickets.py get N | status N "Todo|In Progress|Done" | body N file.md`. Format body: intro, Tahap, Prioritas, Bergantung pada, Dokumen, Konteks, Yang dibuat (- [x]), Selesai bila, Sumber, Catatan dengan hasil uji. Centang hanya yang benar-benar diuji; yang butuh login tulis "diuji di Lite 23".

Status per 16 Des 2026 (malam):
- Done: 01, 02, 03, 04, 08, 10, 12, 16, 17, 30, 31.
- In Progress (kode selesai, sisa uji login/perangkat di Lite 23): 05, 06, 07, 09, 11, 13, 14, 15, 18, 19, 20, 21, 22, 29.
- Lite 23: checklist perangkat sudah ditulis di body tiket; dijalankan bersama user (login Google oleh user).
- Lite 24–28: tidak dikerjakan (PD-18: tanpa native; PD-19 ikut PD-18). Body tiket mencatat alasannya.

## Yang perlu diingat
- **Anggaran JS awal 199,8 / 200 KB** (install/update di `platform/pwa.ts`, persist di `platform/storage.ts`, keduanya dimuat setelah start). Fitur baru di layar pertama hampir pasti melewatinya. Pengungkit berikutnya: `createDemoProject` lazy di studio (`createDemo` jadi async di 3 pemanggil + rehydrate), perlu persetujuan user.
- Ubahan di `app/` sesi ini: `preview/capture-story.ts` (`captureCurrentScreen` → Blob), `lib/qr.ts` (+tes), `lib/lite-link.ts`, `story-editor/continue-on-phone.tsx`, `story-editor/use-lite-deep-link.ts`, `story-editor/outline.tsx` (menu "Lanjutkan di HP"), `components/layout/workspace.tsx`, `components/layout/small-screen-notice.tsx`, `vite-env.d.ts` (`VITE_LITE_URL`).
- Service worker: `sw/sw.js` diisi plugin `lite-sw` (vite.config.ts) saat build. Uji offline/update: konfigurasi `lite-preview-sw` (port 3203, `--bypass-lock`) di .claude/launch.json, matikan server untuk simulasi offline.
- Editor: `features/editor/` (narasi, chat + sheet + logika murni yang dites, formulir untuk tipe fase 2). Mode Lihat + unduh: `features/view/scene-view.tsx` (kelas capture studio, potongan = PNG).
- Temuan studio (belum diubah): `addCharacter` mengisi `settings.povCharacterId ??= id`, jadi karakter pertama yang ditambah ke workspace template jadi pemilik HP workspace. Lite memakai pemilik scene terakhir.

## Langkah berikutnya
1. Lite 23 bersama user (lihat checklist di tiket). Sebelumnya: go.hubbit.city di Firebase Authorized domains dan CORS API produksi; deploy hanya bila diminta.
2. Perbarui Claude Doc Lite: PD-13 sekarang project di `mobile-pwa/`; PD-18 ditolak (tanpa native), PD-19 ikut PD-18. Dokumen lokal `documents/AU-Studio-Product-Alignment-and-P0.md` sudah dicatat.
