# Lanjutan: AU Studio Lite (mobile-pwa)

Kerjakan tiket di https://github.com/users/milyas26/projects/6 ([Lite 01..31]) satu per satu secara detail, sampai selesai. Bahasa ke user: Indonesia santai ("gua/lu"). Spesifikasi: Claude Doc https://claude.ai/artifact/6PgS2dNVXvCB23dbBTBFN1 dan `documents/AU-Studio-Product-Alignment-and-P0.md` v2.3 (PD-10, PD-13..PD-19).

## Keputusan user
- Lite = PWA di folder `mobile-pwa/` (project Vite sendiri, bukan entry kedua di app/), domain go.hubbit.city, fase 1 mulai 16 Des 2026.
- Membuat workspace di Lite wajib login (PD-14). Toggle Tulis/Lihat (PD-15) dihapus 30 Des 2026. Tidak ada Preview bab/scene, unduh hanya per blok satu PNG (PD-16). Versi Lite: fitur krusial saja, ringan, clean, aksesibel (PD-17). PD-18 diputuskan 16 Des 2026: Lite tetap PWA, tanpa app native (Lite 25–28 tidak dikerjakan). PD-19 ikut PD-18: tanpa Sign in with Apple (Lite 24 tidak dikerjakan).
- Jangan deploy produksi, jangan commit, kecuali diminta. Jangan masukkan kredensial Google.
- 16 Des 2026 (malam): semua jenis blok bisa dibuat dan diedit di Lite, semuanya dengan editor studio (Simple/Advanced) supaya editor seragam dan unduhan sama dengan app. Editor chat gelembung, form, dan narasi buatan Lite dihapus. Ukuran unduhan sama dengan studio (Asli default, 9:16, 4:5, 3:4, 1:1). Tiket Lite 14, 15, 16, 30, 31 sudah diberi bagian "Pembaruan 16 Des 2026".

## Arsitektur (baca mobile-pwa/README.md)
- `@/` = `../app/src` (store, tipe, sync, akun, registry blok, simulator dipakai ulang). `~/` = `mobile-pwa/src`.
- Plugin `studio-overrides` di vite.config.ts mengganti `app/src/lib/firebase.ts` dengan `src/platform/firebase.ts` berdasarkan path asli (api.ts impor relatif). `resolve.dedupe` untuk paket bersama.
- Store studio bekerja pada "active project": layar pakai `useWorkspace(projectId)` (features/workspace/use-workspace.ts). Lite autosave (`src/lib/autosave.ts`) memanggil `saveDraft`.
- Semua fitur browser/native lewat `src/platform` (ESLint menegakkan). Sheet = `<dialog>` (`ui/sheet.tsx`); setiap sheet menambah entri history (`openLayer` di lib/router.ts) supaya tombol back menutup sheet. Form di sheet di-mount saat buka (tanpa setState di effect; footer pakai `SheetFooter`).
- Aksi di ActionSheet jalan lewat `whenSettled`.
- Dev: `npm run dev` port 3200 (proxy /api ke API lokal :3002). Preview build port 3201, worker lokal 3202. Entri `.claude/launch.json`: lite, lite-preview, lite-worker.
- Cek: `npx tsc --noEmit && npx eslint . && npm test && npm run build` (build gagal bila JS awal > 250 KB gzip / CSS > 25 KB, scripts/check-budget.mjs). Baseline JS awal 188 KB, Lighthouse LCP 2,6 s.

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
- **Anggaran JS awal 199,7 / 250 KB (batas dinaikkan dari 200 pada 23 Des 2026), CSS awal 21,7 / 25 KB** (install/update di `platform/pwa.ts`, persist di `platform/storage.ts`, keduanya dimuat setelah start). Demo dimuat lazy sejak 16 Des 2026 (disetujui user): `createDemo` di store studio sekarang async (`Promise<string>`), rehydrate menunggu demo sebelum `hasHydrated`, pemanggil di `projects-view.tsx` dan `project-switcher.tsx` ikut menunggu.
- Ubahan di `app/` 16 Des 2026 (malam): `stores/workspace-store.ts` (`createDemo` async, demo lazy), `features/projects/projects-view.tsx`, `features/projects/project-switcher.tsx`.
- Ubahan di `app/` sesi sebelumnya: `preview/capture-story.ts` (`captureCurrentScreen` → Blob), `lib/qr.ts` (+tes), `lib/lite-link.ts`, `story-editor/continue-on-phone.tsx`, `story-editor/use-lite-deep-link.ts`, `story-editor/outline.tsx` (menu "Lanjutkan di HP"), `components/layout/workspace.tsx`, `components/layout/small-screen-notice.tsx`, `vite-env.d.ts` (`VITE_LITE_URL`).
- Service worker: `sw/sw.js` diisi plugin `lite-sw` (vite.config.ts) saat build. Uji offline/update: konfigurasi `lite-preview-sw` (port 3203, `--bypass-lock`) di .claude/launch.json, matikan server untuk simulasi offline.
- Editor: `screens/block.tsx` → `features/editor/studio-editor.tsx` (lazy) merender `blockEditors` studio dengan `BlockModeBar` dan `TooltipProvider` (tooltip studio butuh provider; studio memasangnya di `main.tsx`). Paket `radix-ui` dan `class-variance-authority` ditambahkan ke Lite untuk itu.
- Tampilan editor studio di HP: `features/editor/studio-editor.css`, stylesheet Tailwind terpisah yang dimuat bersama editor (`@reference` styles.css + `@source` folder studio), supaya CSS awal tetap di anggaran. Isinya hanya override di `.lite-studio-editor`: ukuran Lite (field 16px/48px, label 14px, hint 13px, tombol 44px), grid 3–4 kolom jadi 2, baris `group/item` boleh turun baris, kontrol hover selalu tampil. Studio desktop tidak tersentuh.
- Pratinjau dan unduh: `features/editor/editor-actions.tsx` (ikon mata + Selesai) membuka `features/view/preview-sheet.tsx`, satu blok (kelas capture studio, potongan = PNG). Semua tombolnya di baris atas sheet (`export-bar.tsx`, prop `header` di `ui/sheet.tsx`), bukan bar bawah, supaya HP-nya besar. Ukuran di `features/view/sizes.ts` mengikuti `OUTPUT_SIZES` studio, default `phone` (Asli). Bingkai iPhone bawaan di Lite paling tipis (`BEZEL.usual = BEZEL.min` di `main.tsx`; studio tetap 12), pilihan di Tema tetap berlaku. Pesan saat sheet terbuka = toast melayang di bawah sheet (`ui/sheet-notice.tsx`).
- **Mode Lihat dihapus, 30 Des 2026** (keputusan user, menggantikan toggle PD-15): scene hanya mode menulis. Halaman /tutorial di landing (`home.ts`, `tutorial/dasar.tsx`) dan video HP Ep 7 masih menyebut Lihat; ubah bersamaan dengan deploy Lite.
- Temuan studio (belum diubah): `addCharacter` mengisi `settings.povCharacterId ??= id`, jadi karakter pertama yang ditambah ke workspace template jadi pemilik HP workspace. Lite memakai pemilik scene terakhir.

- **Revamp workspace, 30 Des 2026** (aturan: `docs/design/design-system.md`): `ui/page.tsx` (bar atas dan bawah punya ruang sendiri), `ui/flat-list.tsx`, `ui/field.ts`, `StatusBar dock` di bawah untuk workspace, karakter, dan pengaturan; "Lanjutkan" dari `features/workspace/last-scene.ts`; karakter punya halaman ringkasan dan alamat per bagian (`/w/:p/k/:c/:bagian`). Field di halaman karakter dan pengaturan lebih besar (`.lite-form`); editor blok tetap ukuran studio.
- **Revamp scene dan editor, 30 Des 2026**: `screens/scene.tsx`, `features/blocks/*`, `features/editor/studio-editor.css` (tampilan editor studio khusus Lite). Salinan sebelum: `brand/figcraft-lite/build/lite-src-sebelum-scene`.
- **Akun, Paket, dan Pembayaran, 30 Des 2026**: `screens/profile.tsx`, `screens/billing.tsx` (pilih paket, daftar aplikasi dari `appsAddedBy`, status pembayaran). Beranda sengaja tidak diubah (keputusan user).
- **Getaran (haptic), 30 Des 2026**: `src/platform/haptics.ts`. Sejak 31 Des durasi Android 25 ms ke atas (10 ms tidak terasa di HP user). Chrome Android diam saat HP mode senyap atau "getaran media" dimatikan, dan halaman tidak bisa tahu. Satu pendengar klik untuk semua yang bisa diketuk, termasuk card dan baris yang membuka halaman (keputusan user); `data-haptic` untuk kekuatan lain; pesan berhasil/gagal lewat `ToastHaptics` di `main.tsx`; bisa dimatikan di Akun. iPhone: hanya iOS 17.4 sampai 26.4 (trik saklar tersembunyi, ditutup Apple di 26.5 menurut laporan pengembang).
- **Card & daftar workspace di Beranda, 30 Des 2026** (`src/screens/home.tsx`, FigCraft halaman 02h, `brand/figcraft-lite/revamp7.py`): hanya gayanya yang berubah (sampul tegak, baris tanpa kotak, status menggantikan waktu). Contoh cerita memakai baris yang sama di semua keadaan. Pilihan bahasa di header hanya untuk tamu; setelah masuk ada di Akun. Susunan Beranda dan hero tamu sengaja tetap, atas permintaan user.
- **Halaman kosong setelah deploy, 30 Des 2026**: berkas `/assets/` yang tidak ada dijawab 404 `no-store` (`worker/index.js`), bukan `index.html`. `public/recover.js` (dimuat sebelum app) mengambil ulang berkas yang gagal lalu memuat ulang halaman, maksimal 4 kali, sesudah itu tombol "Coba lagi". `sw/sw.js` tidak menyimpan HTML sebagai skrip dan tidak memasang versi campur. Temuan yang belum diperbaiki: `platform/pwa.ts` menunggu `load` yang sudah lewat, jadi service worker tidak terpasang.
- **Tab Karakter, 30 Des 2026** (`src/features/workspace/characters-tab.tsx`): dua bagian, Karakter utama dan Karakter pendukung, dari `role` karakter (diatur di form Profil). Foto besar "Pemilik HP" dihapus atas permintaan user. Seperti di studio, tiap bagian punya tombol "Tambah karakter" bergaris putus-putus yang langsung mengisi perannya; tombol "+ Tambah" di atas dihapus.
- **Tab Aset, 30 Des 2026** (`/w/:p/aset`, `src/features/workspace/assets-tab.tsx`): menu bawah baru seperti halaman Aset di studio: unggah, saring per label, status dipakai, hapus gambar yang tidak dipakai (dengan Urungkan). Terbaru di atas. `usedAssetIds` dipakai bersama dari `app/src/features/assets/used-assets.ts`.

## Langkah berikutnya
1. Lite 23 bersama user (lihat checklist di tiket). Sebelumnya: go.hubbit.city di Firebase Authorized domains dan CORS API produksi; deploy hanya bila diminta.
2. Perbarui Claude Doc Lite: PD-13 sekarang project di `mobile-pwa/`; PD-18 ditolak (tanpa native), PD-19 ikut PD-18. Dokumen lokal `documents/AU-Studio-Product-Alignment-and-P0.md` sudah dicatat.
