# AU Studio Lite

Versi HP AU Studio: PWA di **go.hubbit.city**. Fiturnya lebih sedikit dari studio desktop, tapi jalur dari ide ke PNG siap posting tetap utuh. Spesifikasi: [AU Studio Lite: PWA, Android, dan iOS](https://claude.ai/artifact/6PgS2dNVXvCB23dbBTBFN1). Tiket: [project AU Studio Lite](https://github.com/users/milyas26/projects/6).

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3200 (API lokal lewat proxy /api, lihat .env.development)
npm run build    # typecheck, build ke dist/, lalu cek anggaran ukuran
npm run budget   # cek anggaran ukuran dari dist/ yang sudah ada
npm test
npm run lint
```

API lokal harus jalan di `localhost:3002` (`npm --prefix ../api run dev`). Dev server meneruskan `/api/*` ke sana, jadi API tidak perlu menambah CORS untuk port 3200.

## Deploy (go.hubbit.city)

Worker Cloudflare `au-studio-lite` (`wrangler.jsonc`), terpisah dari `au-studio` (app.hubbit.city). Jalankan hanya saat memang mau rilis:

```bash
npm run deploy          # build (dengan cek anggaran) lalu wrangler deploy
npx wrangler deploy --dry-run   # cek konfigurasi tanpa upload
npx wrangler dev --port 3202    # worker lokal dari dist/ (uji fallback SPA dan proxy auth)
```

- `custom_domain` membuat DNS go.hubbit.city otomatis saat deploy pertama (zona hubbit.city ada di akun yang sama).
- Sebelum login di produksi berjalan: tambahkan `go.hubbit.city` ke Firebase Authentication → Settings → Authorized domains, dan `https://go.hubbit.city` ke `CORS_ORIGINS` API.
- Di Google Cloud Console (project `au-studio-adeb9`) → APIs & Services → Credentials → OAuth client "Web client (auto created by Google Service)": tambahkan `https://go.hubbit.city` ke Authorized JavaScript origins dan `https://go.hubbit.city/__/auth/handler` ke Authorized redirect URIs. Tanpa ini Google menolak dengan `Error 400: redirect_uri_mismatch`, karena authDomain Lite adalah go.hubbit.city.
- `worker/index.js` hanya menangani `/__/auth/*` (diteruskan ke Firebase, supaya redirect Google kembali ke origin yang sama) dan `/.well-known/*`. Semua yang lain file statis dari `dist/`, dengan fallback SPA.
- Cache diatur di `public/_headers`: `/assets/*` immutable setahun; `/`, `index.html`, `sw.js`, `manifest.webmanifest` `no-cache`.

## Kode bersama dengan studio

Lite tidak menyalin kode studio. Modul di `../app/src` diimpor apa adanya lewat alias `@/`:

| Dipakai ulang | Untuk |
| --- | --- |
| `stores/workspace-store`, `stores/selectors` | Data workspace, bab, scene, blok, karakter |
| `types/story` | Model data dan skema |
| `features/sync` | Sinkron ke akun, offline, konflik |
| `features/account` | Sesi dan akun |
| `features/content-blocks/registry` | Membuat blok baru dengan isi awal yang benar |
| `features/simulator` | Layar app untuk mode Lihat dan unduh PNG |
| `lib/templates/starter-templates` | Template starter |

Kode Lite sendiri ada di `src/` (alias `~/`). Modul studio yang perlu versi HP diganti lewat alias di `vite.config.ts`:

- `app/src/lib/firebase.ts` → `src/platform/firebase.ts` (plugin `studio-overrides`, berdasarkan path asli, karena `lib/api.ts` mengimpornya secara relatif): di go.hubbit.city `authDomain` = go.hubbit.city, dan resolver popup/redirect tidak dimuat saat start.

Paket yang dipakai kedua sisi di-*dedupe* (`resolve.dedupe`) supaya React dan store tidak terbelah dua.

## Struktur

```
src/
  main.tsx          entry: sync, autosave, toaster
  app.tsx           memilih layar dari URL
  lib/routes.ts     URL ↔ layar (murni, dites)
  lib/router.ts     history, Kembali, tutup sheet dengan tombol back
  lib/autosave.ts   simpan otomatis (studio memakai tombol Simpan)
  platform/         semua fitur browser atau native: login, share, back, haptics
  screens/          satu file per layar
  ui/               komponen dasar: TopBar, Sheet, ListGroup, Button, EmptyState
```

## Aturan

- Fitur browser atau native (share, login, getar) hanya lewat `src/platform`. ESLint menolak pemakaian langsung di luar folder itu.
- Target sentuh minimal 44 pt, label tombol berupa kata, paling banyak satu sheet terbuka.
- Fitur baru masuk Lite hanya bila ada di jalur ide ke PNG, bisa dipakai dalam 3 tap, dan tidak melampaui anggaran ukuran.
