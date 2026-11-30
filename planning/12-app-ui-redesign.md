# Plan 12: Desain Ulang UI Setelah Login (App Shell & Design System)

## 1. Overview

| Field | Value |
|---|---|
| Plan ID | PLAN-012 |
| Name | Post-Login App Shell, Design Tokens & Screen Redesign |
| Priority | P1 – High |
| Complexity | Large |
| Status | Planned |
| Dependencies | PLAN-003, PLAN-005, PLAN-006, PLAN-011 |
| Related Requirements | UX-SHELL, UX-KPI, UX-A11Y-UI, UX-MOTION (Proposed — lihat §1.3) |

### 1.1 Objective

Mengganti UI setelah login yang sekarang terbaca sebagai template (header horizontal, primary indigo di semua aksi, kartu seragam, tanpa hierarki data) menjadi **aplikasi analitik yang punya wajah**: shell sidebar + sheet, tipografi terpasang, angka tabular, dan satu elemen identitas produk — **Jejak Bukti** (rencana → tool → hasil) yang muncul di setiap jawaban.

Hasil yang ingin dicapai: pengguna baru bisa menjawab "ini aplikasi apa, sedang di workspace mana, dan apa yang harus kulakukan sekarang" dari layar pertama tanpa membaca instruksi.

### 1.2 Scope

**In Scope:**
- Token visual baru di `apps/web/src/index.css` (ground, surface, border, accent, chart-1..3, radius, spacing) sesuai direction `framed-sheet` (§3).
- Tipografi IBM Plex Sans + IBM Plex Mono, di-self-host di `apps/web/public/fonts/`, dengan `font-variant-numeric: tabular-nums`.
- App shell baru di `apps/web/src/features/workspaces/components/AppShell.tsx`: sidebar 228px + topbar 48px + sheet putih inset 8px radius 16, fold di mobile.
- Komponen bersama di `apps/web/src/components/ui.tsx`: `Button` (primary near-black / secondary outline / ghost), `Card` (border 1px, tanpa shadow), `KpiStrip`, `DataTable` primer, `EmptyBlock`, `StatusPill`, `FieldLabel`.
- Redesain layar: `OverviewPage`, `DatasetsPage`, `DatasetDetailPage`, `DatasetExplorerPage`, `AnalysisListPage`, `AnalysisPage`.
- Update `docs/core_docs/Design.md` §4.1, §4.3, §5.1 agar token dan shell yang dipakai kode sama dengan dokumen.
- Verifikasi visual: `lint.mjs --app` + `inspect.mjs --app` 0 FAIL di 1440 / 768 / 390.

**Out of Scope:**
- Halaman auth (`/login`, `/register`, `/verify-otp`) — sudah di luar keluhan "setelah login"; disentuh hanya untuk konsistensi token bila murah.
- Dashboard widget & persistensi hasil (Plan 07).
- Tema gelap. Token gelap tetap ada, tapi tidak diuji visual di plan ini (§1.4 OQ-2).
- Penambahan dependency UI baru (Radix, shadcn, chart library). Chart tetap SVG yang sudah ada di `features/analysis/components.tsx`.
- Perubahan backend, kontrak API, atau perilaku data.

### 1.3 Requirements Traceability

Tidak ada ID requirement UI di PRD untuk redesain ini; ID berikut **Proposed** dan tidak boleh dipromosikan menjadi requirement PRD tanpa keputusan pemilik produk.

| Requirement ID | Deskripsi | Rencana Implementasi | Sumber |
|---|---|---|---|
| UX-SHELL | Setiap layar setelah login menampilkan produk, scope workspace, dan navigasi utama | App shell sidebar + topbar + sheet | `Design.md` §5.1 |
| UX-KPI | Layar ikhtisar menjawab satu pertanyaan dengan angka terbesar di layar | KPI strip + blok pertanyaan utama | `references/app-screens.md` §2.2, §5 |
| UX-A11Y-UI | Kontras ≥4.5:1, target sentuh ≥44px, focus terlihat | Token + komponen + cek inspector | PRD WCAG 2.1 AA |
| UX-MOTION | Motion hanya feedback (press/hover/focus), hormati `prefers-reduced-motion` | §7 | `emil-design-eng`, `app-screens.md` §2.8 |

### 1.4 Open Decisions

| ID | Keputusan | Default yang dipakai plan | Konsekuensi bila diubah |
|---|---|---|---|
| OQ-1 | Warna aksi: tetap `--primary: #4F46E5` (PRD) atau retint ke teal `#1B6C80` | **Tetap token PRD**, tapi `--primary` **tidak** dipakai sebagai isi tombol; tombol utama near-black `#1D1F20`, indigo hanya untuk satu state terpilih dan link | Retint butuh perubahan `Design.md` §4.1 + persetujuan; tanpa itu, indigo dipertahankan |
| OQ-2 | Tema gelap ikut diuji visual sekarang? | Tidak. Token gelap tetap valid, tidak diukur | Menambah 1 task verifikasi dan waktu |
| OQ-3 | Font self-host vs Google Fonts CDN | Self-host `woff2` di `public/fonts` (tanpa request pihak ketiga) | CDN lebih cepat mulai, tapi bocor referer dan bergantung jaringan |

**Aturan konflik skill:** `design-taste-frontend` melarang indigo/violet; PRD `Design.md` menetapkannya. Sesuai urutan otoritas AGENTS (PRD > lainnya), token PRD menang. Larangan indigo diperlakukan sebagai aturan *penggunaan*, bukan perubahan token: indigo tidak dipakai di chrome, tidak di setiap tombol, dan tidak jadi hue chart utama.

---

## 2. Diagnosis UI Sekarang (bukti dari kode)

| Temuan | Bukti | Akibat |
|---|---|---|
| Primary indigo di semua aksi | `apps/web/src/index.css` `--primary: #4f46e5`; `components/ui.tsx` `buttonVariants.primary` | Terbaca sebagai template AI generik |
| Tidak ada sidebar | `AppShell.tsx` hanya `<header>` horizontal | Tidak sesuai `Design.md` §5.1 (sidebar 256px) dan tidak ada scope yang terlihat |
| Kanvas sempit | `AppShell.tsx` `max-w-5xl` di desktop | Sisa ruang kanan mati; tabel dan KPI tidak muat |
| Tidak ada tipografi merek | `index.css` `font-family: ui-sans-serif, system-ui...` | Tidak ada huruf yang benar-benar dimuat; angka tidak tabular |
| Kartu seragam | `components/ui.tsx` `Card` = `rounded-lg border p-6` untuk semua hal | Tidak ada hierarki: kartu jawaban dan kartu utilitas sama besar |
| Ikhtisar hampa | `OverviewPage.tsx` hanya satu `Card` berisi link | Layar pertama tidak menjawab pertanyaan apa pun |
| Aksi baris berisik | `DatasetsPage.tsx` tiga tombol ghost per baris (Ubah nama/Proses ulang/Hapus) | Data dan aksi sama kuat; baris jadi ramai |
| Angka tidak sejajar | Tidak ada `tabular-nums` maupun rata kanan | Kolom angka bergoyang |

---

## 3. Arah Desain (dealt)

Hasil `node <design-taste-frontend>/scripts/draw.mjs --app`:

| Field | Nilai |
|---|---|
| Style | `framed-sheet` — light |
| Seed | `522665683` |
| Kind | `analytics` |
| Screens | `overview`, `analytics`, `list`, `detail` |
| Tanggal deal | 2026-11-27 |

**The move (tidak boleh dipecah):** satu frame bertint menahan sidebar dan topbar 48px tanpa garis pemisah; pekerjaan duduk di sheet putih inset 8px dari tepi kanan dan bawah, radius 16, edge 1px, **tanpa shadow**. Tab aktif = underline 2px.

**Kalimat ide:**
> Di aplikasi ini, **jejak bukti setiap angka** menjadi **strip tiga langkah yang sama di setiap jawaban** (rencana → tool → hasil → grounded).

**Signature element: Jejak Bukti.** Satu strip ringkas di bawah setiap jawaban analisis yang menunjukkan `plan.tool` → `result.row_count` → status grounding. Bukan hiasan: ia menjelaskan mengapa angka bisa dipercaya, satu-satunya hal yang tidak dimiliki dashboard biasa.

**Wajah yang dipilih:**
- Frame di-tint biru-abu netral (`#F9FBFC`), sheet tetap putih.
- IBM Plex Sans untuk teks; IBM Plex Mono hanya untuk ID dan angka tabel (satu pekerjaan).
- Accent teal `#1B6C80` hanya di data (chart utama) dan satu state terpilih — tunduk pada OQ-1.

**Pertanyaan satu layar:**

| Layar | Pertanyaan | Blok terbesar |
|---|---|---|
| Ikhtisar | "Apa yang harus aku lakukan sekarang?" | Langkah berikutnya + angka dataset terakhir |
| Dataset | "Dataset mana yang siap dianalisis?" | Tabel dataset, status & baris |
| Detail dataset | "Apakah dataset ini layak dipakai?" | Skor kualitas + kolom + aksi Analisis |
| Explorer | "Isi barisnya seperti apa?" | Tabel virtual |
| Analisis (daftar) | "Percakapan mana yang berjalan?" | Daftar sesi |
| Analisis (chat) | "Berapa jawabannya, dan dari mana?" | Jawaban + Jejak Bukti + bukti data |

**Kontribusi `ui-ux-pro-max` dan konfliknya:** rekomendasi "Data-Dense Dashboard" + checklist aksesibilitas dipakai. Rekomendasi warnanya (`#3B82F6` biru, CTA `#F97316` oranye) dan Fira Code **ditolak** karena bertabrakan dengan house rules `design-taste-frontend` (satu hue per chart, tanpa monospace di luar ID/angka, tanpa palet oranye-terracotta). Checklist yang diambil: kontras 4.5:1, target sentuh, `prefers-reduced-motion`, focus terlihat, tanpa emoji ikon.

---

## 4. Token

Semua nilai dari sheet, bukan dikarang. Lampirkan ke `:root` di `apps/web/src/index.css`.

```css
:root {
  --ground: #f9fbfc;
  --surface: #ffffff;
  --raised: #f4f6f8;
  --active: #ebedee;
  --border: #e8eaec;
  --rule: #f0f1f2;
  --control: #cdced1;
  --text: #131416;
  --muted: #5d5f60;
  --accent: #1b6c80;
  --positive: #1e7b4f;
  --negative: #c4242a;
  --warning: #92400e;
  --chart-1: #1b6c80;
  --chart-2: #2f70bb;
  --chart-3: #a86f0c;
  --pill-positive-bg: #dcfae5; --pill-positive-ink: #04250e;
  --pill-negative-bg: #ffedea; --pill-negative-ink: #831c1e;
  --pill-warning-bg: #fffbeb; --pill-warning-ink: #92400e;
  --pill-neutral-bg: #ebedee;  --pill-neutral-ink: #353736;
  --radius-card: 8px;
  --radius-control: 6px;
  --radius-sheet: 16px;
  --sheet-inset: 8px;
  --row-height: 48px;
  --sidebar-width: 228px;
  --topbar-height: 48px;
  --gap: 24px;
  --pad: 24px;
  --control-height: 32px;
  --fs-title: 22px;
  --fs-section: 16px;
  --fs-kpi: 28px;
  --fs-body: 14px;
  --fs-small: 12px;
  --font: "IBM Plex Sans", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
}
```

### 4.1 Pemetaan token lama → baru

| Token sekarang | Nilai | Menjadi | Alasan |
|---|---|---|---|
| `--background` | `#ffffff` | `--ground` `#f9fbfc` | Frame dan sheet harus beda satu tone |
| `--surface` | `#f8fafc` | `--raised` `#f4f6f8` | Satu tone di bawah sheet |
| `--surface-raised` | `#ffffff` | `--surface` `#ffffff` | Nama diselaraskan |
| `--border` | `#e2e8f0` | `--border` `#e8eaec` | Netral, bukan biru |
| `--foreground` | `#0f172a` | `--text` `#131416` | Netral, kontras lebih tinggi |
| `--muted-foreground` | `#475569` | `--muted` `#5d5f60` | Netral; tetap ≥4.5:1 |
| `--primary` | `#4f46e5` | tetap (OQ-1), dipakai hanya link/focus | PRD |
| `--primary-foreground` | `#ffffff` | tetap | PRD |
| (baru) | — | `--accent`, `--chart-1..3` | Hue data |
| `--ring` | `#4f46e5` | tetap | Focus tetap terlihat |

**Aturan pakai:**
- Tombol utama = near-black `#1D1F20` (var baru `--primary-fill`), bukan `--primary`. Satu tombol utama per layar.
- Accent hanya di data dan satu state terpilih. Total piksel berwarna <3%.
- Tanpa gradient, glow, glass, backdrop blur, shadow saat diam.
- Radius hanya tiga: kartu 8, kontrol 6, sheet 16.

---

## 5. Shell (`AppShell.tsx`)

```
┌───────────┬──────────────────────────────────────┐
│ sidebar   │ topbar 48px (tinggi, tanpa garis)     │
│ 228px     ├──────────────────────────────────────┤
│           │ ╭ sheet putih, inset 8px kanan/bawah ╮│
│           │ │ radius 16, edge 1px, tanpa shadow  ││
│           │ │ pad 24                              ││
│           │ ╰─────────────────────────────────────╯│
└───────────┴──────────────────────────────────────┘
```

- **Sidebar:** mark + "InsightFlow AI" di atas; switcher workspace; grup nav "Kerja" (Ikhtisar, Dataset, Analisis) dan "Sistem" (Pengaturan bila ada); footer baris pengguna + tombol keluar. Baris 34px, label 14px, ikon 16px outline 1.5px. Item aktif = pill abu `--active`, bukan accent.
- **Topbar:** tidak wajib memuat semua. Isi: breadcrumb/objek atau pencarian; cluster kanan = status kuota ringkas + akun. Bila kosong, hilangkan, jangan dikosongkan.
- **Sheet:** `margin: 0 var(--sheet-inset) var(--sheet-inset) 0`, `border-radius: var(--radius-sheet)`, `border: 1px solid var(--border)`, `background: var(--surface)`.
- **Kanvas:** `padding: var(--pad)`, satu `--gap` 24px horizontal dan vertikal. Tidak ada `max-w-5xl`; pakai lebar sheet.
- **Mobile (<768px):** frame hilang, sheet jadi layar penuh; topbar 48px (menu, judul, satu aksi); nav jadi sheet penuh; target sentuh ≥44px.
- **Tablet (768–1100px):** sidebar lipat ke topbar, tabel pertahankan 4–5 kolom.

**Aritmetika grid (tulis komentar di kode):** di 1440 dengan frame 228 dan gutter 24, lebar sheet ≈ 1204; konten ≈ 1156; 4 kolom = `4×271 + 3×24 = 1156`. Tiga KPI = `3×369 + 2×24 = 1155`. Angka harus menutup; jangan biarkan kartu berhenti 120px sebelum tepi.

---

## 6. Blueprint Layar

### 6.1 `OverviewPage` — Ikhtisar
Pertanyaan: "Apa yang harus aku lakukan sekarang?"
1. Title row: `h1` nama workspace (22px/600) + satu kalimat temuan (14px muted) + aksi utama "Unggah dataset".
2. KPI strip = **satu kontainer** dibagi 1px hairline, 4 sel: Dataset, Baris terproses, Sesi analisis, Run 7 hari. Label 12px muted di atas, nilai 28px/400 tabular. Tanpa ikon, tanpa sparkline.
3. "Langkah berikutnya": satu blok, bukan tiga kartu. Bila belum ada dataset → ajakan unggah + cara kerja 3 langkah (unggah → jelajah → tanya). Bila ada → dataset terakhir + tombol "Analisis".
4. "Terakhir dibuka": tabel 4–5 baris, ID mono 8 karakter, status pill, waktu relatif, aksi teks "Buka".

### 6.2 `DatasetsPage` — Dataset
Pertanyaan: "Dataset mana yang siap dianalisis?"
- Title row + tombol "Unggah dataset".
- Filter bar satu baris: pencarian (min 256px), status, urutan; tinggi kontrol 32px.
- Tabel, bukan `ul`: kolom Nama (identitas, lebar terbesar) · Status · Baris · Kolom · Format · Diperbarui · Aksi. Angka rata kanan tabular. Header 12px muted sentence case, tanpa band. Baris 48px, hairline 1px.
- Aksi baris: satu kebab. Ubah/Proses ulang/Hapus pindah ke menu. Baris yang butuh tindakan (gagal) → aksi teks "Proses ulang" terlihat.
- Total di atas tabel ("24 dataset"), paginasi di bawah ("1–20 dari 24").
- Empty: frame + header tetap, satu kotak dashed 38px + link "Unggah dataset pertama".

### 6.3 `DatasetDetailPage`
Pertanyaan: "Apakah dataset ini layak dipakai?"
- Breadcrumb: Dataset / nama (h1 22px) + chip tipe (CSV/XLSX) + aksi "Analisis AI" (utama) dan "Explorer" (outline).
- Baris KPI 4 sel: baris, kolom, skor kualitas, null rate. Angka 28px tabular.
- Tabel kolom: Nama asli · Nama ternormalisasi · Tipe · Null % · Distinct. Null % rata kanan.
- Satu kartu "Kualitas data" dengan temuan (kolom null tinggi), bukan chart dekoratif.
- Footer aksi destruktif terpisah, outlined merah, konfirmasi menyebut nama dataset.

### 6.4 `DatasetExplorerPage`
Pertanyaan: "Isi barisnya seperti apa?"
- Toolbar: pemilih versi, pencarian, filter; tinggi 32px; satu baris di mobile (chip).
- Tabel AG Grid memakai token baru: header 12px muted, tanpa band, angka rata kanan tabular, zebra dimatikan (AG Grid `odd-row-background` = surface).
- Sheet memakai lebar penuh; tidak `max-w-none` hack — shell yang menentukan.

### 6.5 `AnalysisListPage`
Pertanyaan: "Percakapan mana yang berjalan?"
- Title row + tombol "Sesi baru".
- Daftar sesi sebagai baris 56–64px: judul, dataset, jumlah pesan, waktu relatif, chevron. Bukan grid kartu.
- Empty: satu kotak dashed + "Mulai dari dataset" link.

### 6.6 `AnalysisPage` — chat
Pertanyaan: "Berapa jawabannya, dan dari mana?"
- Header: judul sesi, link dataset, link semua sesi.
- Pesan pengguna: blok kanan, `--raised`, radius 8. Pesan assistant: teks 14–16px, lalu **Jejak Bukti** (strip 3 langkah), lalu chart, lalu bukti data (tabel 4–6 baris + "Lihat semua").
- Stage indicator: teks + titik berdenyut halus, `aria-live="polite"`.
- Composer sticky bawah, input 40px, satu tombol kirim near-black.
- Plan panel tetap transparan, tapi jangan lebih menonjol dari jawaban.
- Chart: satu hue (`--chart-1`), gridline 3–5 hairline, tanpa legenda untuk satu seri, tanpa titik di setiap data.

---

## 7. Motion & Interaction

Motion hanya feedback. Tidak ada entrance animation di layar aplikasi.

| Elemen | Nilai | Catatan |
|---|---|---|
| Press | `transform: scale(0.97)`, 160ms `--ease-out` | Semua tombol dan baris yang bisa diklik |
| Hover | transisi warna 150–200ms | Hanya `@media (hover: hover) and (pointer: fine)` |
| Panel/menu buka | 180–220ms `--ease-out` | Hanya yang benar-benar mengapung |
| Stage indicator | opacity/scale 1.2s loop | Berhenti saat `prefers-reduced-motion` |
| Semua transform | hanya `transform`/`opacity` | Jangan animasikan width/height |

`@media (prefers-reduced-motion: reduce)`: buang perpindahan, pertahankan transisi warna/opacity yang membantu pemahaman.

---

## 8. Implementation Tasks

### Task ID: TASK-1201
**Task Name:** Token, Tipografi, dan Sinkronisasi `Design.md`
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Medium |
| Status | Planned |
| Dependencies | — |
| Related Requirements | UX-SHELL, UX-A11Y-UI |

**Steps:**
1. Ganti blok `:root` di `apps/web/src/index.css` dengan token §4; pertahankan nama lama hanya sebagai alias sementara bila dipakai luas.
2. Tambah `@font-face` untuk IBM Plex Sans 400/500/600 dan Plex Mono 400/500 dari `apps/web/public/fonts/`; `font-display: swap`.
3. Tambah kelas `.num { font-variant-numeric: tabular-nums; }` dan `td.num, th.num { text-align: right; }`.
4. Update `docs/core_docs/Design.md` §4.1 (tabel warna), §4.3 (radius/spacing), §4.5 (token implementasi) dan §5.1 (shell 228px) agar sama dengan kode.
5. Hapus pemakaian `bg-black/40` pada dialog? Tidak — itu scrim, bukan gradient; biarkan.

**Verify:** `npm run build` sukses; halaman lama masih tampil (belum rusak) sebelum task berikut.

### Task ID: TASK-1202
**Task Name:** App Shell Baru
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Medium |
| Status | Planned |
| Dependencies | TASK-1201 |
| Related Requirements | UX-SHELL |

**Steps:**
1. Tulis ulang `AppShell.tsx`: sidebar + topbar + sheet, sesuai §5.
2. Tambah `SidebarNav` internal (tidak perlu file baru bila <120 baris) dengan item aktif memakai pill `--active`.
3. Mobile: menu membuka sheet penuh; tutup dengan Escape; fokus kembali ke tombol menu.
4. Pertahankan alur logout, `WorkspaceSelector`, dan `Outlet` yang ada.
5. Jangan hapus `lib/cn.ts` atau pola query yang ada.

**Verify:** buka `/app/:id/overview` di 1440 dan 390; sidebar tidak mengambil >30% lebar di 390.

### Task ID: TASK-1203
**Task Name:** Komponen Bersama (Button, Card, KPI, Table, Empty)
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Medium |
| Status | Planned |
| Dependencies | TASK-1201 |
| Related Requirements | UX-KPI, UX-A11Y-UI |

**Steps:**
1. `Button`: varian `primary` (near-black `--primary-fill`), `secondary` (putih + border), `ghost` (teks). Tinggi 32px, radius 6, `:active` scale 0.97.
2. `Card`: `border: 1px solid var(--border)`, radius 8, padding 20–24, **tanpa shadow**.
3. `KpiStrip`: satu kontainer, sel dibagi 1px `--rule`; prop `items: {label, value, unit?}`.
4. `DataTable`: header 12px muted, baris 48px, hairline, angka rata kanan tabular; tanpa zebra.
5. `EmptyBlock`: kotak dashed radius 8, tinggi ±38px, satu kalimat.
6. `StatusPill`: pale tint pasangan token; `white-space: nowrap`.
7. Pertahankan `Input`, `FieldLabel`, `FormError`; sesuaikan tinggi/border saja.

**Verify:** tiap varian tampil di satu halaman contoh sementara (boleh di Overview), lalu hapus halaman contoh sebelum commit.

### Task ID: TASK-1204
**Task Name:** Redesain Ikhtisar
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Planned |
| Dependencies | TASK-1202, TASK-1203 |
| Related Requirements | UX-KPI |

**Steps:** Ikuti §6.1. Data KPI dihitung dari query yang sudah ada bila tersedia; bila tidak ada endpoint agregat, tampilkan hanya angka yang bisa dihitung dari daftar dataset (jumlah dataset, baris total) dan **jangan mengarang** angka sesi/run. Bila perlu endpoint baru, tunda ke task terpisah dan tampilkan blok itu sebagai "belum tersedia" — jangan buat API palsu.

**Verify:** layar 1440×900 memuat title row, KPI strip, dan blok langkah berikutnya tanpa scroll.

### Task ID: TASK-1205
**Task Name:** Daftar & Detail Dataset + Explorer
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Large |
| Status | Planned |
| Dependencies | TASK-1203 |
| Related Requirements | UX-SHELL, UX-A11Y-UI |

**Steps:** Ikuti §6.2–§6.4. Pindahkan aksi baris ke satu kebab (dialog yang sudah ada tetap dipakai). Jangan ubah kontrak API atau parameter URL. AG Grid: matikan zebra, set font/angka dari token.

**Verify:** semua aksi lama (rename/reprocess/delete, paginasi, filter) masih bekerja; `npm test` 19+ lulus.

### Task ID: TASK-1206
**Task Name:** Layar Analisis (daftar + chat) dan Jejak Bukti
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Large |
| Status | Planned |
| Dependencies | TASK-1203 |
| Related Requirements | UX-KPI, UX-A11Y-UI |

**Steps:** Ikuti §6.5–§6.6. Tambah komponen `EvidenceTrail` (Jejak Bukti) yang membaca `plan.tool`, `result.row_count`, `grounded`; pakai juga di riwayat (field sudah dikirim backend sejak fix `f480dda`). Pertahankan `aria-live`, streaming, dan chart SVG yang ada.

**Verify:** kirim satu pertanyaan, lihat strip muncul; buka ulang sesi, strip tetap muncul.

### Task ID: TASK-1207
**Task Name:** Gate Visual & Verifikasi
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Planned |
| Dependencies | TASK-1202..1206 |
| Related Requirements | UX-A11Y-UI, UX-MOTION |

**Steps:**
1. `node "<design-taste-frontend>/scripts/lint.mjs" --app apps/web/src`
2. `node "<design-taste-frontend>/scripts/inspect.mjs" --app <url>` untuk 6 layar.
3. Perbaiki setiap FAIL; setiap WARN dianggap salah kecuali bisa dipertahankan ke desainer dalam satu kalimat.
4. Buka semua screenshot 1440/768/390; perbaiki tiga masalah terburuk; ulangi maksimal 3 putaran.
5. Catat hasil pengukuran di §11 As-Built.

**Verify:** 0 FAIL di ketiga lebar untuk 6 layar; tidak ada `panel-void`, `ragged-row`, `no-data-hue`, teks <11px, atau placeholder data.

---

## 9. Commit Plan

| # | Commit | Isi |
|---|---|---|
| 1 | `feat(web): adopt framed-sheet design tokens and IBM Plex type` | `index.css`, font, `Design.md` |
| 2 | `feat(web): rebuild authenticated shell with sidebar and sheet` | `AppShell.tsx`, nav |
| 3 | `feat(web): add shell primitives for buttons, KPIs, tables and empty states` | `components/ui.tsx` |
| 4 | `feat(web): redesign workspace overview with KPI strip` | `OverviewPage.tsx` |
| 5 | `feat(web): redesign dataset list, detail and explorer` | dataset pages, AG Grid theme |
| 6 | `feat(web): redesign analysis screens with evidence trail` | analysis pages, `EvidenceTrail` |
| 7 | `test(web): cover evidence trail and shell navigation` | test baru |

Tidak ada commit bila build/test merah. Tidak commit `docs/` (gitignored) — pembaruan `Design.md` tetap di working tree lokal.

---

## 10. Verification Checklist

- [ ] `cd apps/web; npm test` — semua lulus (minimal 19 + test baru).
- [ ] `cd apps/web; npm run build` — exit 0.
- [ ] `lint.mjs --app apps/web/src` — tanpa temuan terlarang.
- [ ] `inspect.mjs --app` 6 layar × 3 lebar — 0 FAIL.
- [ ] Kontras teks ≥4.5:1 (termasuk placeholder).
- [ ] Target sentuh ≥44px di 390px.
- [ ] Focus terlihat di semua kontrol.
- [ ] `prefers-reduced-motion` mematikan perpindahan.
- [ ] Tidak ada angka karangan; angka yang tidak tersedia ditampilkan sebagai "belum tersedia".
- [ ] Riwayat analisis tetap menampilkan plan/chart/evidence setelah reload.

---

## 11. Risks

| Risiko | Dampak | Mitigasi |
|---|---|---|
| KPI ikhtisar butuh endpoint agregat yang belum ada | Task 1204 melebar ke backend | Batasi ke angka yang sudah bisa dihitung; endpoint baru jadi plan terpisah |
| Perubahan token memecah AG Grid | Tabel explorer berubah warna/tak terbaca | Petakan token AG Grid eksplisit di `index.css`; cek 1440/768/390 |
| Font self-host menambah aset | Repo membesar ~100–200 KB | Subset latin, hanya 4 file `woff2` |
| Indigo PRD vs larangan skill | Dua sumber bertabrakan | OQ-1: token tetap, pemakaian dibatasi; catat di As-Built |
| Redesain menyentuh banyak file sekaligus | Sulit di-review | Commit per task (§9) |

---

## 12. Definition of Done

- [ ] Token §4 aktif di `index.css`; tidak ada nilai warna hard-coded di komponen (kecuali token).
- [ ] Shell sidebar + sheet tampil di semua layar setelah login; fold benar di 390.
- [ ] Enam layar mengikuti blueprint §6 dan punya satu `h1` masing-masing.
- [ ] Tidak ada gradient, glow, glass, shadow saat diam, emoji, zebra, header uppercase, angka rata kiri.
- [ ] Maksimal tiga radius; satu gap; kartu satu baris berbagi tepi bawah.
- [ ] Jejak Bukti tampil konsisten di jawaban live dan riwayat.
- [ ] `lint`/`inspect` 0 FAIL; screenshot dibuka dan dikritik.
- [ ] `npm test` dan `npm run build` hijau.
- [ ] `Design.md` §4 dan §5.1 diselaraskan dengan kode.

---

## 13. As-Built

*(Diisi saat implementasi: deviasi, bukti verifikasi, dan yang belum tercakup.)*

**Status:** TASK-1201..1206 implemented; TASK-1207 partially verified (lint yes, browser inspect blocked).

### Yang diimplementasikan

| Task | Perubahan |
|---|---|
| TASK-1201 | Token §4 di `apps/web/src/index.css`; 5 `@font-face` IBM Plex (Sans 400/500/600, Mono 400/500) di `apps/web/public/fonts/`; kelas `.num`; AG Grid dipetakan ke token. `tailwind.config.ts` memetakan nama lama (`bg-surface`, `text-foreground`, `bg-surface-raised`) ke token baru agar komponen lama tetap berfungsi. |
| TASK-1202 | `AppShell.tsx`: sidebar 228px + topbar mobile 48px + sheet putih inset 8px radius 16; nav pill `--active`; panel menu mobile dengan Escape, scrim, dan fokus kembali ke tombol menu; logout dan `WorkspaceSelector` dipertahankan. |
| TASK-1203 | `components/ui.tsx`: `Button` primary/secondary/ghost (near-black `--primary-fill`, `:active` scale 0.97), `Card` tanpa shadow, `KpiStrip`, `EmptyBlock`, `StatusPill`; `Input`/`FieldLabel`/`FormError` dipertahankan. |
| TASK-1204 | `OverviewPage.tsx`: title row, KPI strip, blok langkah berikutnya, tabel "Terakhir dibuka". |
| TASK-1205 | `DatasetsPage.tsx` jadi tabel dengan kebab menu (rename/reprocess/delete), total + paginasi; `DatasetDetailPage.tsx` dengan breadcrumb + KPI strip + aksi; `DatasetExplorerPage.tsx` toolbar 32px; AG Grid tanpa emoji di header, zebra mati. |
| TASK-1206 | `EvidenceTrail` (Jejak Bukti) di `features/analysis/components.tsx`, dipakai live dan riwayat; pesan pengguna `--raised`; chart satu hue (`--chart-1`) dengan 4 gridline; `AnalysisListPage.tsx` jadi daftar baris + form sesi baru; composer chat sticky. |
| TASK-1207 | `lint.mjs --app apps/web/src`: **0 FAIL, 8 WARN** (semua disengaja, lihat bawah). |

### Deviasi dari plan (disengaja)

1. **KPI ikhtisar:** "Dataset", "Siap dianalisis", "Sesi analisis" dihitung dari `meta.total` endpoint yang ada. "Run 7 hari" tampil `—` dengan catatan "belum tersedia: belum ada endpoint agregat" — tidak ada angka karangan.
2. **Detail dataset:** KPI "null rate" tidak ditampilkan karena API dataset belum mengirimkannya (hanya `quality_score`). KPI jadi 3 sel.
3. **Footer hapus di detail dataset:** tidak ditambahkan; aksi hapus/rename/reprocess tetap satu tempat di daftar dataset (kebab + dialog). Menghindari duplikasi dialog destruktif.
4. **Jumlah pesan per sesi** di daftar analisis tidak ada di `AnalysisSession`; baris menampilkan judul, ID dataset (mono 8 karakter), waktu relatif, chevron.
5. **Test shell navigation** tidak dibuat; test baru hanya `EvidenceTrail.test.tsx` (3 kasus). Shell diverifikasi lewat build/typecheck, bukan render test.
6. Tombol placeholder "Simpan ke Dashboard" dihapus dari jawaban (fitur dashboard belum ada; placeholder dilarang §12).

### Verifikasi

| Pemeriksaan | Hasil |
|---|---|
| `npm run build` (`tsc --noEmit && vite build`) | exit 0 |
| `npm test` | 22 lulus (19 lama + 3 `EvidenceTrail`) |
| `lint.mjs --app apps/web/src` | 0 FAIL, 8 WARN |
| `inspect.mjs` 6 layar × 3 lebar | **belum dijalankan** — backend/API tidak berjalan; halaman app butuh auth + data |
| Font aset | 5 woff2 latin, total ~100 KB, lisensi OFL (`@fontsource` IBM Plex) |
| Dark theme | token ada, tidak diuji visual (OQ-2) |

**WARN yang dipertahankan (alasan satu kalimat):**
- `animate-pulse` pada titik stage — disyaratkan §7.3 sebagai indikator proses; sudah `motion-safe:` sehingga mati saat `prefers-reduced-motion`.
- `font-mono` pada ID/angka — plan §3 membatasi Plex Mono justru untuk ID dan angka tabel.
- `—` (10×) — penanda data yang belum tersedia, bukan style; §12 melarang angka karangan.
- Indigo `--primary`/`--ring` — token PRD, dipakai hanya link dan fokus sesuai OQ-1 (baris diberi `taste-skill-ignore` beralasan).

### Belum tercakup / risiko

- Six-screen browser inspection dan screenshot critique belum dilakukan.
- Tema gelap belum diukur.
- Belum ada commit; `docs/` tetap lokal (gitignored).