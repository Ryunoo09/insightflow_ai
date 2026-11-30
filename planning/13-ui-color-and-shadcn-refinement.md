# Plan 13: Penajaman UI — Warna 60:30:10, Ikon, dan Adopsi Komponen shadcn/ui

## 1. Overview

| Field | Value |
|---|---|
| Plan ID | PLAN-013 |
| Name | Colour Ratio, Icon Pass & shadcn/ui Component Adoption |
| Priority | P1 – High |
| Complexity | Medium–Large |
| Status | Implemented (TASK-1301..1304, 1305 sebagian; 1306 sebagian). Rev. chrome gelap 2026-11-30. **§1.4 dan §6 digantikan PLAN-014** (palet Cloud/Cool Gray/Analytics Blue) — komponen shadcn tetap berlaku |
| Dependencies | PLAN-012 (shell, token §4, primitives sudah ada) |
| Related Requirements | UX-A11Y-UI, UX-MOTION, UX-SHELL (Proposed di PLAN-012 §1.3) |

### 1.1 Objective

Melanjutkan PLAN-012: pertahankan shell/token/direction `framed-sheet` yang sudah ada, lalu (a) beri warna dengan proporsi **60:30:10**, (b) pasang **ikon** satu set satu ukuran, (c) ganti komponen yang sekarang dirakit tangan (kebab menu, dialog, select) dengan komponen **shadcn/ui**.

### 1.2 Scope

**In Scope:**
- Token warna 60:30:10 di `apps/web/src/index.css` + pemetaan `apps/web/tailwind.config.ts`.
- Ikon `lucide-react` (sudah terpasang) di sidebar, topbar, tabel, tombol; satu ukuran 16px, stroke 1.5.
- Adopsi shadcn/ui untuk: `Button`, `Input`, `Badge`, `Dialog`, `AlertDialog`, `DropdownMenu`, `Select`, `Tooltip`, `Label`.
- **Token bridge:** tambah nama variabel yang diharapkan shadcn (`--muted`, `--popover`, `--card`, `--secondary`, `--destructive`, `--input`, `--accent-foreground`, dst) yang **dipetakan ke token PLAN-012**, bukan ke palet zinc bawaan shadcn.
- Perbaikan hasil audit §5 (uppercase chip, ukuran dash "belum tersedia", tombol ganda di `OverviewPage`, indigo di indikator stage).

**Out of Scope:**
- Perubahan backend/API/kontrak data.
- Dashboard widget (PLAN-07).
- Tint permukaan (surface) dengan warna accent.
- Ganti font; IBM Plex tetap.
- Tema gelap sebagai target visual (tetap token-only, OQ-2 PLAN-012).

### 1.3 Keputusan terbuka

| ID | Keputusan | Nilai diputuskan | Konsekuensi bila diubah |
|---|---|---|---|
| OQ-1 | Arti "60:30:10" | **DIPUTUSKAN — bobot peran, bukan hitungan piksel**: 60 netral dasar, 30 netral struktur, 10 accent+semantik (§6); chroma nyata ≤5% | Bila diartikan 10% piksel berwarna, melanggar direction `framed-sheet` (`colourBudget: under 3%`) dan aturan unslop "permukaan app tetap netral" |
| OQ-2 | shadcn: full vs subset | **DIPUTUSKAN — subset** — hanya komponen yang menggantikan rakitan tangan (§7) | Full shadcn menarik ~15 paket + `tailwindcss-animate`; bundle naik |
| OQ-3 | Install via CLI atau vendoring manual | **DIPUTUSKAN — vendoring manual** (tanpa CLI, tanpa alias `@/`, import tetap relatif) | CLI butuh network + `components.json` + path alias di `tsconfig.json` |
| OQ-4 | Pemisahan chrome vs sheet | **DIPUTUSKAN — chrome gelap, sheet terang** (rev. 2026-11-30) | Lihat §1.4 |

### 1.4 Revisi arah visual (2026-11-30, setelah review screenshot)

> **Digantikan PLAN-014.** Chrome gelap dan accent teal di bawah ini tidak lagi berlaku. Palet resmi sekarang Cloud White 60 / Cool Gray 30 / Analytics Blue 10; lihat `planning/14-slate-blue-palette-migration.md`. Bagian ini dipertahankan sebagai riwayat keputusan.

Pemilik produk menilai hasil TASK-1301..1304 terlalu putih: `--ground #f9fbfc` di atas `--surface #ffffff` hanya beda 2%, sehingga gagasan `framed-sheet` tak terbaca. Referensi yang dipakai: Raycast (chrome gelap, isi terang, accent kecil tapi pekat).

| ID | Keputusan | Nilai |
|---|---|---|
| OQ-4a | Chrome vs sheet | **Chrome gelap, sheet terang.** Sidebar + topbar memakai token `chrome.*` graphite (`--chrome #14161a`); sheet isi tetap putih (`--surface`). |
| OQ-4b | Hue accent | **Teal yang sudah ada** (`--accent #1b6c80`); pada chrome dipakai `--chrome-accent #4fb3c7` (teal diterangkan agar terbaca di graphite). Tidak menambah hue baru. |

Konsisten dengan aturan "permukaan **isi** netral": yang berwarna adalah **rangka chrome**, bukan surface konten. Token `chrome.*` terpisah sehingga halaman auth (`LoginPage`, `RegisterPage`, `VerifyOtpPage`) tetap terang.

Catatan: aksen nav aktif memakai pill terisi (`bg-chrome-active`), **bukan** border kiri berwarna — `impeccable detect` menandai `border-l-2` sebagai anti-pattern *side-tab*, jadi dibuang.

---

## 2. Konflik material dengan aturan yang berlaku

Wajib diputuskan sebelum eksekusi (AGENTS §3: jangan tambah dependency/scope tanpa ADR).

| # | Instruksi | Bentrok dengan | Bukti |
|---|---|---|---|
| C1 | "Gunakan komponen dari library shadcn/ui" | PLAN-012 §1.2 Out of Scope: *"Penambahan dependency UI baru (Radix, shadcn, chart library)"* | `planning/12-app-ui-redesign.md` L36 |
| C2 | "Tambahkan beberapa warna, proporsi 60:30:10" | Direction `framed-sheet`: `colorBudget: under 3%`; dan aturan `unslop`/`impeccable`: surface app tetap netral, satu accent dipakai jarang | `.taste-skill/direction.json` → `colourBudget` |
| C3 | shadcn butuh token dengan nama berbeda + `@/` alias | Config sekarang tidak punya path alias, `components.json`, atau `@radix-ui/*` | `apps/web/tsconfig.json` (tanpa `paths`), `apps/web/package.json`, `Test-Path components.json = False`, `node_modules/@radix-ui` tidak ada |

**Rekomendasi:** C1 disetujui sebagai scope baru PLAN-013 dengan **subset** + token bridge (OQ-2/OQ-3), dan C2 diselesaikan sebagai OQ-1 (rasio sebagai bobot peran, permukaan tetap netral). Tanpa itu, PLAN-013 turun jadi "ikon + perbaikan audit" saja.

**Status persetujuan:** pemilik produk menyetujui ketiga rekomendasi (OQ-1 bobot peran, OQ-2 subset, OQ-3 vendoring manual). C1 tetap dicatat sebagai perubahan scope terhadap PLAN-012 §1.2 dan diselesaikan lewat plan ini, bukan lewat ADR terpisah.

---

## 3. Kondisi aset sekarang (bukti)

| Aset | Fakta |
|---|---|
| Dependensi UI | `lucide-react@0.454`, `clsx`, `tailwind-merge`, `zustand`, `@tanstack/react-query`, `ag-grid-*`. **Belum ada** `@radix-ui/*`, `class-variance-authority` |
| Token | hex di `:root` (`index.css` L38–81), bukan format HSL triplet shadcn |
| Tailwind color map | `background/ground/surface/raised/active/rule/border/control/foreground/muted-foreground/accent/chart/primary.{DEFAULT,fill,foreground}/success/warning/danger/info/ring/pill.*` |
| Sudah pakai lucide | `MoreHorizontal` (kebab) di `DatasetsPage.tsx:3`, `ChevronRight` di `AnalysisListPage.tsx:3` |
| SVG tangan | Hamburger di `AppShell.tsx:108-110` |
| Rakitan tangan | Kebab: state `openMenu` + Escape (`DatasetsPage.tsx:44,47-54`). Dialog: state `Dialog` (`DatasetsPage.tsx:28,43`). Select: elemen `<select>` |
| `cn` util | `apps/web/src/lib/cn.ts` (kompatibel shadcn) |

---

## 4. Direction (dipertahankan, tidak diganti)

`unslop` mewajibkan arah ditulis dulu; `impeccable` mewajibkan refinement **mempertahankan** identitas yang ada. Jadi direction `framed-sheet` PLAN-012 dipertahankan, hanya ditambah aturan pemakaian warna.

- **Product.** Ruang analitik untuk orang non-teknis: unggah CSV/XLSX, jelajah isi, tanya pakai bahasa sehari-hari.
- **Character.** Tenang, presisi, sedikit teknis.
- **World.** Meja kerja: satu lembar kertas putih di atas bidang ber-tint, garis penggaris tipis, satu alat ukur yang dibaca serius.
- **Moments.** (1) strip **Jejak Bukti** (rencana → tool → hasil → grounded); (2) satu chart satu hue dengan angka tabular. Warna hidup di dua tempat ini.
- **Signature.** ID dataset 8 karakter monospace + strip Jejak Bukti 3 langkah, konsisten di jawaban live dan riwayat.

Bukan redesign: chrome tetap netral, sheet tetap putih, tanpa shadow, radius tetap tiga.

---

## 5. Audit (temuan ber-bukti, urut pass `unslop`)

| # | Pass | Temuan | Lokasi | Perbaikan |
|---|---|---|---|---|
| A1 | Colour | Indikator stage "aktif" memakai `bg-primary` (indigo `#4f46e5`), sedangkan OQ-1 PLAN-012 membatasi indigo ke link/focus saja | `features/analysis/components.tsx:32` | Pakai `--accent` (teal) + `--info` untuk state proses |
| A2 | Type | Chip/kolom format di-uppercase | `DatasetDetailPage.tsx:88`, `DatasetsPage.tsx:197` (`.toUpperCase()`) | Sentence case dari label peta tipe (`Csv` → teks "CSV" sebagai data, bukan `uppercase` gaya) |
| A3 | Details | Nilai "belum tersedia" ditulis `—` sebesar 28px di KPI strip; direction bilang dash harus seukuran label, bukan seukuran value | `OverviewPage.tsx:77` | Pindahkan `—` ke ukuran label + keterangan di sekitarnya |
| A4 | Layout | Tombol utama di `OverviewPage` disalin tangan sebagai `<Link>` + `bg-primary-fill`, bukan lewat `Button` | `OverviewPage.tsx:108-113` (duplikat `components/ui.tsx:14`) | Pakai satu komponen `Button` (varian `asChild`) |
| A5 | Icons | Sidebar/nav tanpa ikon; hamburger berupa SVG inline | `AppShell.tsx:46-58,108-110` | Ikon lucide: `LayoutDashboard`, `Table2`, `MessageSquare`, `Menu`, `LogOut` |
| A6 | Icons | Kebab & chevron ada, belum satu ukuran/stroke yang dijamin | `DatasetsPage.tsx`, `AnalysisListPage.tsx` | Standarkan 16px / stroke 1.5 |
| A7 | Details | Kebab menu & dialog dirakit tangan (state + Escape + scrim sendiri) → risiko fokus/trap a11y | `DatasetsPage.tsx:28,43,44` | Ganti ke `DropdownMenu` + `Dialog`/`AlertDialog` shadcn (Radix: trap fokus, `aria-*` benar) |
| A8 | Colour | Belum ada indikator "item nav aktif" yang memakai accent; sekarang hanya pill abu | `AppShell.tsx:139` | Tambah rule 2px accent di item aktif (sesuai direction: "2px underline / accent, satu state terpilih") |

Yang **tidak** ditemukan (jangan diperbaiki): tidak ada gradient, glow, colored shadow, backdrop-blur, `transition-all`, `uppercase` gaya, atau animasi loop liar di kode app (hasil grep 0 match). Desain sekarang sudah bersih dari slop khas AI.

---

## 6. Warna 60:30:10

### 6.1 Definisi peran (OQ-1)

| Porsi | Peran | Token | Nilai | Dipakai di |
|---|---|---|---|---|
| **60** | Basis netral | `--ground`, `--surface` | `#f9fbfc`, `#ffffff` | Frame + sheet (seluruh latar layar) |
| **30** | Struktur netral | `--raised`, `--active`, `--rule`, `--border`, `--control`, `--text`, `--muted` | `#f4f6f8`, `#ebedee`, `#f0f1f2`, `#e8eaec`, `#cdced1`, `#131416`, `#5d5f60` | Kartu, hairline, header tabel, teks |
| **10** | Accent + semantik | `--accent`, `--accent-soft`\*, `--accent-ink`\*, `--chart-1..3`, `--primary-fill`, pill semantik | lihat §6.2 | 1 tombol utama/layar, 1 nav aktif, chart, angka kunci, status |

\* token baru.

### 6.2 Token yang ditambahkan

```css
/* accent ramp — satu hue, dua langkah */
--accent: #1b6c80;        /* sudah ada: chart-1, stage aktif */
--accent-ink: #14515f;    /* baru: accent sebagai teks (tool Jejak Bukti) */
```

Catatan implementasi: `--accent-soft` dari draf awal **tidak** dipasang karena belum ada permukaan terpilih yang memakainya; ditunda sampai ada state terpilih nyata. Menambah token tanpa pemakai = dead config.

Aturan pakai (ditegakkan di review):
- Accent tidak pernah jadi latar area besar (>1 sel).
- Maksimum satu tombol `primary-fill` per layar.
- Total piksel chroma dijaga **≤5%** (bukan 10%) — lihat OQ-1; 10% diperlakukan sebagai *bobot*, karena 10% piksel berwarna akan melampaui `colourBudget` direction.
- Semua pasangan accent-teks **wajib** diukur ≥4.5:1 sebelum selesai (task 1302, langkah verifikasi).

### 6.3 Yang **tidak** dilakukan

- Tidak men-tint `--ground`/`--surface` dengan hue (melanggar direction + unslop).
- Tidak memakai gradient hue, tidak ada palet kedua.
- Tidak menaikkan accent jadi warna tombol utama (tombol utama tetap `--primary-fill` near-black).

---

## 7. Rencana adopsi shadcn/ui

### 7.1 Subset komponen (OQ-2)

Hanya yang menggantikan rakitan tangan atau mengurangi kode:

| Komponen shadcn | Menggantikan | Alasan |
|---|---|---|
| `Button`, `Input`, `Label` | `components/ui.tsx` Button/Input/FieldLabel | Satu API, `asChild` untuk `<Link>` (selesai A4) |
| `DropdownMenu` | kebab `openMenu` di `DatasetsPage` | Fokus/trap/keyboard benar |
| `Dialog` + `AlertDialog` | state `Dialog` di `DatasetsPage` | Konfirmasi hapus butuh trap fokus + `aria-modal` |
| `Select` | `<select>` status/urutan | Konsisten + aksesibel |
| `Badge` | `StatusPill`/`Badge` | CVA varian, pertahankan warna pill token |
| `Tooltip` | — | Ikon tanpa label (topbar) |

**Tidak** diadopsi: `Table`, `Card`, `Tabs`, `Form`, `Calendar`, `Chart` (punya sendiri; AG Grid untuk tabel; chart SVG sendiri).

### 7.2 Token bridge (wajib, mencegah palet zinc masuk)

shadcn mengacu `bg-popover`, `bg-card`, `bg-secondary`, `bg-muted`, `bg-destructive`, `border-input`, `ring-offset-background`, `accent-foreground`, dll. Nama ini **wajib dipetakan ke token PLAN-012**, bukan warna default:

| Variabel shadcn | Dipetakan ke |
|---|---|
| `--background` | `--ground` |
| `--foreground` | `--text` |
| `--card`, `--popover` | `--surface` |
| `--card-foreground`, `--popover-foreground` | `--text` |
| `--muted` | `--raised` |
| `--muted-foreground` | `--muted` |
| `--secondary`, `--secondary-foreground` | `--raised`, `--text` |
| `--accent`, `--accent-foreground` | `--accent-soft`, `--accent-ink` |
| `--destructive`, `--destructive-foreground` | `--negative`, `#ffffff` |
| `--input` | `--border` |
| `--ring` | `--ring` (indigo, focus) |
| `--border` | `--border` |
| `--radius` | `var(--radius-control)` |

Ditambah nama Tailwind yang belum ada (`muted`, `popover`, `card`, `secondary.{DEFAULT,foreground}`, `destructive.{DEFAULT,foreground}`, `input`, `accent.foreground`) di `tailwind.config.ts`.

### 7.3 Dependensi baru (butuh persetujuan)

| Paket | Untuk | Ukuran |
|---|---|---|
| `@radix-ui/react-dropdown-menu` | DropdownMenu | kecil |
| `@radix-ui/react-dialog` | Dialog + AlertDialog | kecil |
| `@radix-ui/react-select` | Select | sedang |
| `@radix-ui/react-tooltip` | Tooltip | kecil |
| `@radix-ui/react-slot` | Button `asChild` | sangat kecil |
| `@radix-ui/react-label` | Label | sangat kecil |
| `class-variance-authority` | varian komponen | sangat kecil |

**Tidak** ditambahkan (pilihan sadar, lazy): `tailwindcss-animate` — animasi enter/exit dialog/menu ditulis 3 keyframe kecil sendiri (`<300ms`, transform/opacity saja, hormati `prefers-reduced-motion`), sesuai §7 PLAN-012.

Cara pasang (OQ-3): **vendoring manual** — salin berkas komponen dari shadcn ke `apps/web/src/components/ui/`, import relatif, tanpa `components.json`, tanpa path alias. Kalau CLI lebih disukai, itu menambah `components.json` + `paths` di `tsconfig.json`.

---

## 8. Implementation Tasks

### TASK-1301 — Icon pass
**Steps:** pasang lucide di `AppShell` nav (`LayoutDashboard`, `Table2`, `MessageSquare`, `Menu`, `LogOut`), ganti SVG hamburger; samakan kebab/chevron ke 16px stroke 1.5; ikon ambil warna dari peran teks. **Verify:** tidak ada SVG tangan baru; satu set ikon; `npm run build` 0.

### TASK-1302 — Token warna 60:30:10
**Steps:** tambah `--accent-soft`/`--accent-ink`; petakan ulang penggunaan accent (§6.1); perbaiki A1 & A8; **ukur kontras** setiap pasangan accent-teks (harus ≥4.5:1) dan catat hasil. **Verify:** ukur rasio glyph ber-tint; catat di As-Built.

### TASK-1303 — shadcn foundation (GATED OQ-2/OQ-3)
**Steps:** tambah dependensi §7.3; tulis token bridge §7.2 di `index.css` + `tailwind.config.ts`; salin `Button`, `Input`, `Label`, `DropdownMenu`, `Dialog`, `AlertDialog`, `Select`, `Badge`, `Tooltip`; tulis keyframe kecil pengganti `tailwindcss-animate`. **Verify:** `npm run build`; komponen baru render di halaman contoh sementara, lalu hapus.

### TASK-1304 — Migrasi komponen
**Steps:** ganti kebab `DatasetsPage` → `DropdownMenu`; state dialog → `Dialog`/`AlertDialog`; `<select>` → `Select`; tombol utama → `Button asChild` (selesai A4); `StatusPill` → `Badge` bertoken. Pertahankan kontrak API, parameter URL, dan teks aksi. **Verify:** rename/reprocess/delete, paginasi, filter masih bekerja; fokus terkunci di dialog; Escape menutup; `npm test` hijau.

### TASK-1305 — Perbaikan audit sisa
**Steps:** A2 sentence case; A3 ukuran dash; periksa ulang tiap layar terhadap §5. **Verify:** grep `toUpperCase` bersih di chip/kolom; tidak ada `—` seukuran value.

### TASK-1306 — Verifikasi & As-Built
**Steps:** `npm run build`, `npm test`, `lint.mjs --app apps/web/src`, `impeccable.cmd detect --json apps/web/src`, `inspect.mjs` 6 layar × 1440/768/390 (butuh backend+Redis hidup); catat di §13. **Verify:** 0 FAIL; screenshot dibuka dan dikritik.

---

## 9. Commit Plan

| # | Commit |
|---|---|
| 1 | `feat(web): add accent ramp and 60:30:10 usage rules` |
| 2 | `feat(web): adopt lucide icons across shell and tables` |
| 3 | `chore(web): add shadcn primitives with bridged design tokens` |
| 4 | `refactor(web): replace hand-rolled menus and dialogs with shadcn` |
| 5 | `fix(web): sentence-case chips, resize empty marker, unify primary button` |
| 6 | `test(web): cover dropdown menu and dialog behaviour` |

Tidak commit bila build/test merah. Tidak commit `docs/` (gitignored). Tidak commit otomatis.

---

## 10. Verification Checklist

- [ ] `npm test` hijau (≥22).
- [ ] `npm run build` exit 0.
- [ ] `lint.mjs --app apps/web/src` tanpa temuan terlarang.
- [ ] `impeccable detect` tanpa temuan yang tak terjawab.
- [ ] Tidak ada palet shadcn default (zinc) yang bocor — semua token hasil bridge.
- [ ] Setiap pasangan accent-teks ≥4.5:1 (angka diukur dicatat).
- [ ] Piksel chroma ≤5%; accent tidak di permukaan besar.
- [ ] Satu tombol utama per layar; satu nav aktif.
- [ ] Satu set ikon, satu ukuran, satu stroke.
- [ ] `inspect.mjs` 6 layar × 3 lebar 0 FAIL (memblokir bila backend mati — catat sebagai belum tercakup).
- [ ] Tidak ada angka karangan; "belum tersedia" tetap jujur.

---

## 11. Risks

| Risiko | Dampak | Mitigasi |
|---|---|---|
| shadcn membawa palet zinc | Tampilan kembali jadi template | Token bridge §7.2 **wajib** sebelum komponen apa pun dipakai |
| Dua sistem token (hex + var shadcn) | Drift, warna tak sinkron | Satu sumber: `:root`; var shadcn hanya alias |
| Tambah 7 paket Radix | Bundle naik; risiko CVE baru | Subset saja; audit `npm ls`; tidak ada `tailwindcss-animate` |
| `Select`/`Dialog` Radix vs AG Grid fokus | Fokus rebutan di explorer | Uji di layar explorer 1440/768/390 |
| 10% chroma melanggar direction <3% | Desain terbaca berwarna | OQ-1: rasio sebagai bobot; target piksel ≤5% |
| Rewrite komponen menusuk kontrak uji lama | `DataExplorer.test.tsx` gagal | Pertahankan `headerName` glyph; jalankan `npm test` tiap task |
| Backend mati saat verifikasi | `inspect.mjs` tak bisa | Jalankan `dev.ps1` + Redis + migrate dulu; kalau tetap gagal, catat sebagai belum tercakup |

---

## 12. Definition of Done

- [ ] Token accent ramp aktif; aturan 60:30:10 terdokumentasi di `docs/core_docs/Design.md` §4.1/§4.5 (lokal, gitignored).
- [ ] Ikon lucide di shell + tabel; tidak ada SVG tangan baru.
- [ ] Komponen hasil audit §5 diganti shadcn; rakitan tangan (kebab/dialog/select) hilang.
- [ ] Token bridge terpasang; tidak ada warna zinc shadcn di DOM.
- [ ] `npm test`, `npm run build`, `lint.mjs` hijau; `impeccable detect` bersih.
- [ ] Semua pengukuran kontras dicatat di §13.
- [ ] Tidak ada gradient/glow/shadow/uppercase gaya/emoji ikon (dicek ulang).

---

## 13. As-Built

**Status:** TASK-1301..1304 implemented dan tervalidasi (build/test/typecheck/lint/detect). TASK-1305 sebagian (A3, A4). TASK-1306: `inspect.mjs` belum dijalankan (backend/Redis mati).

### Yang diimplementasikan

| Task | Perubahan |
|---|---|
| TASK-1301 | Ikon lucide di `AppShell` (`LayoutDashboard`, `Table2`, `MessageSquare`, `LogOut`), hamburger SVG diganti `Menu`; semua ikon 16px stroke 1.5 (`MoreHorizontal`, `ChevronRight` ikut disamakan) |
| TASK-1302 | Token `--accent-soft #e6f0f2`, `--accent-ink #14515f`; `accent` Tailwind jadi `{DEFAULT,soft,ink}`; indikator stage `bg-primary` → `bg-accent`; dash "belum tersedia" turun ke ukuran label |
| TASK-1303 | 5 paket: `@radix-ui/react-dropdown-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-slot`, `@radix-ui/react-label`, `class-variance-authority`. Komponen baru di `apps/web/src/components/shadcn/`: `button`, `input`, `label`, `badge`, `dropdown-menu`, `dialog` |
| TASK-1304 | Kebab `DatasetsPage` → `DropdownMenu`; dialog rename/delete/reprocess → `Dialog` (trap fokus Radix); `Button asChild` menggantikan `<Link>` bertombol di `OverviewPage`; `StatusPill`/`Badge` lewat `badgeVariants` |
| — | `apps/web/src/components/ui.tsx` jadi re-export shadcn (`Button`, `Input`, `Badge`) + primitives milik sendiri (`Card`, `KpiStrip`, `EmptyBlock`, `StatusPill`, `FieldLabel`, `FormError`) |
| TASK-1305 (rev) | Chrome gelap: token `chrome.*`, `AppShell` + `WorkspaceSelector` pindah ke token chrome; sheet tetap putih |
| TASK-1305 (rev 2) | Workspace picker native `<select>` diganti `DropdownMenu` bertoken chrome (popup native tak bisa di-tema, dan tampil sebagai daftar putih di sidebar gelap); `Langkah berikutnya` dirapikan (nomor terpisah, link di footer kartu); catatan KPI jadi "Belum tersedia." |

### Deviasi dari plan (disengaja)

1. **A2 ditolak.** `CSV`/`XLSX` adalah akronim; `.toUpperCase()` benar secara semantik, bukan label gaya. Tidak diubah.
2. **A8 ditolak.** PLAN-012 §5 menetapkan item nav aktif = pill `--active`, **bukan** accent. Menambah bar accent akan melanggar plan yang sudah disetujui. (Di revisi OQ-4, nav aktif tetap pill — sekarang `bg-chrome-active`.)
3. **`--accent-soft` ditunda.** Belum ada permukaan terpilih yang memakainya; token tanpa pemakai = dead config. `--accent-ink` dipakai di nama tool pada Jejak Bukti.
4. **`Select`, `Tooltip`, `AlertDialog` tidak diadopsi.** Native `<select>` (4 tempat) sudah aksesibel dan tidak bermasalah; belum ada tombol ikon-saja yang butuh Tooltip; konfirmasi destruktif memakai `Dialog` Radix (trap fokus + Escape) sehingga `@radix-ui/react-alert-dialog` tak perlu.
5. **Token bridge §7.2 diganti.** Komponen shadcn ditulis memakai kelas token yang ada (`bg-surface-raised`, `bg-active`, `border-border`, `text-muted-foreground`), bukan menambah variabel gaya shadcn. Alasan: `--muted` milik proyek ini adalah teks, sedangkan `--muted` shadcn adalah permukaan → tabrakan nama.
6. **Dependensi 5, bukan 7** (§7.3): `-react-tooltip`, `-react-alert-dialog` tidak dipasang.
7. **Test baru** `components/shadcn/button.test.tsx` (2 kasus) untuk perilaku `asChild`.
8. **Chrome gelap (revisi OQ-4, setelah screenshot review).** Token baru `chrome.{DEFAULT,raised,active,border,text,muted,accent}` di `index.css` + `tailwind.config.ts`; `AppShell` (sidebar, drawer mobile, header mobile, brand, tombol Keluar) dan `WorkspaceSelector` memakai token chrome; sheet isi tetap `bg-surface-raised` putih. `bg-ground` hanya dipakai halaman auth (tetap terang). **Aksen nav aktif = pill terisi, bukan `border-l-2`** — `impeccable detect` menandainya sebagai anti-pattern *side-tab*; border dibuang setelah terdeteksi.

### Verifikasi

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` (`tsc --noEmit`) | exit 0 |
| `npm run build` | exit 0, `built in 7.50s` |
| `npm test` | **26 lulus**, 7 file (24 + 2 `WorkspaceSelector.test.tsx`) |
| `lint.mjs --app apps/web/src` | **0 FAIL, 8 WARN** (sama seperti PLAN-012) |
| `impeccable detect --json apps/web/src` | `[]` (tanpa temuan; `border-l-2` pernah terdeteksi lalu dibuang) |
| Kontras (sheet) | text 18.43:1 · muted 6.42:1 · accent 5.99:1 · accent-ink 8.85:1 · white/primary-fill 16.55:1 · pill positive 14.77:1 · negative 8.63:1 · warning 6.84:1 — semua ≥4.5:1 |
| Kontras (chrome) | chrome-text/chrome 15.16:1 · chrome-muted/chrome 6.87:1 · chrome-accent/chrome 7.42:1 · chrome-text/chrome-active 12.39:1 · chrome-accent/chrome-active 6.06:1 · logo ink/chrome-accent 7.42:1 — semua ≥4.5:1 |
| `npm audit` | 8 kerentanan **pra-ada** di tool dev (`vite`, `vitest`, `tinypool`, `esbuild`, `react-router-dom`); tidak ada dari paket Radix/CVA baru |

### Belum tercakup / risiko

- `inspect.mjs` 6 layar × 1440/768/390 belum dijalankan: butuh backend + Redis + migrasi.
- Tema gelap belum diukur (OQ-2 PLAN-012).
- Screenshot critique belum dilakukan.
- Belum ada commit; `docs/` tetap lokal (gitignored).

### Log keputusan

| Waktu | Keputusan | Catatan |
|---|---|---|
| 2026-11-30 | OQ-1 = bobot peran (permukaan netral, chroma ≤5%) | Menjaga direction `framed-sheet` |
| 2026-11-30 | OQ-2 = subset komponen shadcn | Table/Card/Tabs/Form tetap milik sendiri |
| 2026-11-30 | OQ-3 = vendoring manual | Tanpa `components.json`, tanpa alias `@/` |
| 2026-11-30 | OQ-4a = chrome gelap, sheet terang | Revisi setelah review screenshot; `--ground` vs `--surface` beda 2% tak terbaca |
| 2026-11-30 | OQ-4b = teal yang ada + `--chrome-accent #4fb3c7` | Tidak menambah hue baru |
| 2026-11-30 | Workspace picker: native `<select>` → `DropdownMenu` chrome | Popup native tak bisa di-tema; terbaca sebagai kontrol asing di sidebar gelap |
| 2026-11-30 | `Langkah berikutnya` dirapikan | Nomor dipisah dari label (sekuens nyata, bukan ornamen), link dipindah ke footer kartu |

---

## 14. Catatan skill

| Skill | Dipakai untuk | Hasil |
|---|---|---|
| `emil-design-eng` | Aturan motion/timing komponen baru (press 0.97, ≤300ms, easing custom) | Keyframe dialog/menu tulis sendiri, `transform`/`opacity` saja |
| `unslop` | Direction + audit 9 pass (§4, §5) | 8 temuan ber-bukti; arah dipertahankan (bukan redesign) |
| `impeccable` | Gerbang kualitas + detektor mekanis | `impeccable context`: **tidak ada PRODUCT.md/DESIGN.md** terdeteksi (repo pakai `docs/core_docs/Design.md`, gitignored) → refinement lanjut atas kode sebagai konteks; `detect --json` masuk TASK-1306 |
| `ui-ux-pro-max` | Referensi sistem desain | Rekomendasi warna (#3B82F6/#F97316) dan font (Fira Code/Fira Sans) **ditolak**: bertabrakan dengan direction `framed-sheet` + aturan satu-hue PLAN-012. Checklist aksesibilitas + pola "Data-Dense Dashboard" **dipakai** |
