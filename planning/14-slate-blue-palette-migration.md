# Plan 14: Migrasi Palet Slate/Cloud + Blue ke Seluruh UI

## 1. Overview

| Field | Value |
|---|---|
| Plan ID | PLAN-014 |
| Name | Slate/Cloud Palette Migration (60:30:10, Analytics Blue) |
| Priority | P1 – High |
| Complexity | Medium |
| Status | Implemented (TASK-1401–1406; TASK-1407 skipped as P2) |
| Dependencies | PLAN-012 (shell + primitives), PLAN-013 (shadcn subset + chrome tokens) |
| Supersedes | PLAN-013 §1.4 (chrome gelap + teal), PLAN-012 §4 (token netral) |

### 1.1 Objective

Mengganti palet hasil PLAN-012/013 (netral hangat + accent teal + chrome graphite) dengan palet yang ditetapkan pemilik produk: **Cloud White 60%, Cool Gray 30%, Analytics Blue 10%**, teks Charcoal, teks sekunder Slate. Semua permukaan mengikuti palet ini; komponen yang dipakai tetap shadcn/ui subset PLAN-013.

### 1.2 Palet yang ditetapkan (sumber kebenaran)

| Peran | Nama | Hex | Porsi |
|---|---|---|---|
| Latar utama | Cloud White | `#F8FAFC` | 60% |
| Struktur / panel | Cool Gray | `#E2E8F0` | 30% |
| Aksi & data | Analytics Blue | `#2563EB` | 10% |
| Teks | Charcoal | `#0F172A` | — |
| Teks sekunder | Slate | `#64748B` | — |

Tidak ada warna di luar tabel ini kecuali token semantik status (sukses/peringatan/bahaya) dan shade turunan Analytics Blue untuk chart.

---

## 2. Pemetaan token

Menggantikan nilai di `apps/web/src/index.css` `:root`. Nama token tetap (tidak ada rename), supaya Tailwind map dan komponen shadcn tidak perlu diubah strukturnya. Satu token tambahan: `--muted-strong` (§3.1), dipetakan di `apps/web/tailwind.config.ts` sebagai `muted-strong`.

| Token | Lama (PLAN-012/013) | Baru | Peran |
|---|---|---|---|
| `--ground` | `#f9fbfc` | `#F8FAFC` | 60 — latar app |
| `--surface` | `#ffffff` | `#FFFFFF` | 60 — sheet/kartu putih |
| `--raised` | `#f4f6f8` | `#F8FAFC` | 60 — isian kontrol di atas putih |
| `--active` | `#ebedee` | `#E2E8F0` | 30 — state terpilih, header tabel |
| `--border` | `#e8eaec` | `#E2E8F0` | 30 — garis, pemisah |
| `--rule` | `#f0f1f2` | `#E2E8F0` | 30 — hairline baris |
| `--control` | `#cdced1` | `#CBD5E1` | 30 — border kontrol bertekanan |
| `--text` | `#131416` | `#0F172A` | Charcoal |
| `--muted` | `#5d5f60` | `#64748B` | Slate — teks sekunder di atas Cloud/putih |
| `--muted-strong` | (baru) | `#475569` | Slate 600 — teks sekunder di atas Cool Gray |
| `--accent` | `#1b6c80` | `#2563EB` | 10 — aksi, link, data |
| `--accent-ink` | `#14515f` | `#1D4ED8` | 10 — blue sebagai teks di atas putih |
| `--primary` | `#4f46e5` | `#2563EB` | PRD link/focus, kini = Analytics Blue |
| `--primary-fill` | `#1d1f20` | `#2563EB` | Tombol utama |
| `--primary-foreground` | `#ffffff` | `#FFFFFF` | Teks di atas blue |
| `--ring` | `#4f46e5` | `#2563EB` | Focus ring |
| `--chart-1` | `#1b6c80` | `#2563EB` | Series utama |
| `--chart-2` | `#2f70bb` | `#1D4ED8` | Series 2 |
| `--chart-3` | `#a86f0c` | `#60A5FA` | Series 3 |
| `--chrome*` | `#14161a` … | dihapus | Diganti `--active`/`--border` |

**Token chrome dihapus.** Palet 60:30:10 tidak menyediakan chrome gelap; sidebar memakai Cool Gray `#E2E8F0`, sheet memakai Cloud White/putih. Ini membalik OQ-4a PLAN-013 secara sadar.

### 2.1 Token yang tidak diubah

`--positive #1e7b4f`, `--negative #c4242a`, `--warning #92400e`, `--info #0369a1`, pill semantik. Warna status bukan bagian dari rasio 60:30:10; mencampurnya ke palet akan menghapus makna (hijau ≠ biru muda).

---

## 3. Bukti kontras (diukur, bukan dikira)

Dihitung dengan rumus WCAG 2.1 (relative luminance), bukan sampling warna.

| Pasangan | Rasio | Putusan |
|---|---|---|
| Charcoal `#0F172A` di Cloud `#F8FAFC` | 17.06:1 | PASS |
| Charcoal di Cool Gray `#E2E8F0` | 14.48:1 | PASS |
| Slate `#64748B` di Cloud | 4.55:1 | PASS (batas) |
| **Slate di Cool Gray** | **3.86:1** | **FAIL** |
| Slate 600 `#475569` di Cool Gray | 6.15:1 | PASS |
| Slate 600 di Cloud | 7.24:1 | PASS |
| Blue `#2563EB` di Cloud | 4.94:1 | PASS |
| **Blue di Cool Gray** | **4.19:1** | **FAIL** |
| Putih di Blue `#2563EB` | 5.17:1 | PASS |
| Blue 700 `#1D4ED8` di Cloud | 6.41:1 | PASS |
| Cloud vs Cool Gray (permukaan) | 1.18:1 | pemisah surface, bukan teks |

### 3.1 Aturan yang lahir dari pengukuran

1. **Teks sekunder di atas Cool Gray wajib Slate 600 `#475569`** (`--muted-strong`), bukan `#64748B`. Menaruh `--muted` di panel 30% melanggar 4.5:1.
2. **Blue tidak dipakai sebagai teks di atas Cool Gray** (4.19:1). Link biru hanya di atas Cloud/putih; di panel gunakan `#1D4ED8`.
3. Batas 4.55:1 untuk Slate di Cloud tipis. Slate hanya untuk label 12–14px dengan latar Cloud/putih, tidak untuk teks panjang di panel.

---

## 4. Rasio 60:30:10 dalam praktik

| Porsi | Dipakai untuk | Tidak dipakai untuk |
|---|---|---|
| **60** | Latar app (`--ground`), sheet isi (`--surface`), isian input | Panel sidebar, header tabel |
| **30** | Sidebar, topbar, header tabel, hairline, state terpilih, hover, border | Latar area baca panjang |
| **10** | Tombol utama (maks 1/layar), link, item nav aktif, series chart, angka kunci | Latar kartu besar, baris tabel, badge netral |

Aturan pengikat:

- Maksimum **satu tombol biru terisi per layar**; aksi sekunder memakai border + teks.
- Biru tidak pernah menjadi latar blok lebih dari satu kontrol.
- Item nav aktif: latar Cool Gray `#E2E8F0` + teks Charcoal + ikon biru. Bukan bar warna di sisi kiri (`impeccable` menandai itu sebagai *side-tab*).
- Status (sukses/gagal) tetap warna semantik, bukan biru.

---

## 5. Komponen shadcn/ui yang mengikuti palet

Tidak ada komponen baru yang diadopsi. Yang ada di `apps/web/src/components/shadcn/` diarahkan ulang ke token:

| Komponen | Perubahan |
|---|---|
| `button.tsx` | `primary` = `bg-primary-fill` (`#2563EB`) + teks putih; `secondary` = border `--border`, latar `--surface`; `ghost` hover `--raised`. Radius tetap `--radius-control`. |
| `input.tsx` | latar `#FFFFFF`, border `--border`, placeholder `--muted`, focus ring `#2563EB` |
| `label.tsx` | Charcoal, 14px/500 |
| `badge.tsx` | varian semantik tetap; `outline` memakai `--border` + Slate 600 |
| `dropdown-menu.tsx` | latar putih, border `--border`, item hover `--active`, item terpilih teks `#2563EB` |
| `dialog.tsx` | latar putih, border `--border`, judul Charcoal, deskripsi Slate |
| `card`/`kpi`/`table` (dimiliki sendiri) | border `--border`, tanpa shadow |

Yang **tidak** diadopsi (tetap): AG Grid untuk tabel, chart SVG/Recharts milik sendiri, `Card`/`KpiStrip`/`EmptyBlock` milik sendiri.

---

## 6. Implementation Tasks

### TASK-1401 — Token palet
**Steps:** ganti nilai `:root` sesuai §2; hapus blok `chrome.*` (CSS + `tailwind.config.ts`); hapus kelas `chrome.*` dari `AppShell.tsx` dan `WorkspaceSelector.tsx`; `--primary`/`--ring`/`--primary-fill` jadi `#2563EB`. **Verify:** grep `chrome` = 0 di `apps/web/src`; `npm run build` 0; tidak ada kelas chrome di CSS hasil build.

### TASK-1402 — Permukaan 60/30
**Steps:** sidebar + topbar mobile → `bg-active` (`#E2E8F0`) dengan border kanan `--border`; sheet → `bg-surface` putih; header tabel, hover baris, dan state terpilih → `--active`. **Verify:** screenshot 6 layar; sidebar terpisah jelas dari sheet.

### TASK-1403 — Teks sekunder di permukaan 30
**Steps:** setiap `text-muted-foreground` yang duduk di atas `--active`/`--border` diganti `text-muted-strong` (token `--muted-strong: #475569`, dipetakan Tailwind sebagai `muted-strong`). **Verify:** audit §3.1 — tidak ada Slate `#64748B` di atas Cool Gray.

### TASK-1404 — Aksi biru
**Steps:** tombol utama `#2563EB`; link dan nav aktif memakai `#2563EB` di atas Cloud/putih; ikon nav aktif biru. **Verify:** maksimal satu tombol terisi per layar (cek 6 layar).

### TASK-1405 — Chart & angka
**Steps:** `chart-1..3` → `#2563EB`, `#1D4ED8`, `#60A5FA`; area chart memakai tint `#2563EB` 10–15% opacity; angka KPI Charcoal dengan `num` tabular. **Verify:** chart di layar analisis masih terbaca di 1440/768/390.

### TASK-1406 — Verifikasi & As-Built
**Steps:** `npm run typecheck`, `npm run build`, `npm test`, `lint.mjs --app apps/web/src`, `impeccable detect --json apps/web/src`, `inspect.mjs` 6 layar × 1440/768/390 (butuh backend + Redis). **Verify:** 0 FAIL; kontras §3 dicatat ulang dari nilai token final.

---

## 7. Audit konsistensi seluruh planning

Hasil pemeriksaan `planning/*.md` terhadap palet baru.

| Plan | Temuan | Tindakan |
|---|---|---|
| `01-project-foundation.md` | Menyebut token `--background`/`--surface`/`--foreground` (penamaan gaya shadcn) | **Konsisten** — tidak diubah; repo memakai nama `ground/surface/text`, pemetaan dicatat di PLAN-014 §2 |
| `03-authentication-authorization.md` | Sudah menetapkan `Input`, `Button`, `Card`, `Badge` dari shadcn/ui | **Konsisten** — justru mendahului PLAN-013/014 |
| `04-dataset-pipeline-profiling.md` | Token status `--success #15803D`, `--warning #B45309`, `--danger #B91C1C` | **Beda** dengan `--positive #1e7b4f`/`--negative #c4242a` di kode. Bukan bagian palet 60:30:10; disatukan di TASK-1407 (opsional) |
| `05-data-explorer.md` | Full-width, angka tabular, sticky header — tidak menyebut warna | **Konsisten** |
| `06-ai-analysis-engine.md` | Tidak menyebut warna UI | **Konsisten** |
| `07-dashboards-visualizations.md` | Palet chart Indigo/Cyan/Emerald/Amber/Rose; "kartu putih (atau gelap)"; "shadow token sm"; EmptyState "ilustrasi"; komponen bukan shadcn | **Diubah** di revisi PLAN-007 (§8) |
| `08-governance-audit-hardening.md` | `--warning #F59E0B`, `--danger #EF4444` — beda lagi dari PLAN-004 dan dari kode | **Bentrok internal**; dicatat, disatukan di TASK-1407 |
| `09-e2e-testing-production-readiness.md` | Tidak menyebut warna | **Konsisten** |
| `10-job-queue-wakeup-signal.md` | Tidak menyebut UI | **Konsisten** |
| `11-dataset-management-hardening.md` | Tidak menyebut palet | **Konsisten** |
| `12-app-ui-redesign.md` | §4 token netral `#f9fbfc`/`#f4f6f8`/teal/accent; §1.2 melarang shadcn | **Digantikan** PLAN-014 (token) dan PLAN-013 (shadcn). Dokumen dipertahankan sebagai riwayat |
| `13-ui-color-and-shadcn-refinement.md` | §1.4 chrome gelap `#14161a` + teal `#1b6c80`; §6 rasio 60:30:10 versi lama | **Digantikan** §1.4 & §6 oleh PLAN-014; komponen shadcn tetap berlaku |

### 7.1 TASK-1407 — Unifikasi token status (opsional, P2)

PLAN-004, PLAN-008, dan kode memakai tiga set warna status berbeda. Bukan bagian dari palet 60:30:10, jadi **tidak** dikerjakan bersama migrasi ini. Kalau disetujui: satu set `--positive/--warning/--negative/--info`, kontras ≥4.5:1 terhadap Cloud dan putih, dicatat di PLAN-004 sebagai sumber.

---

## 8. Revisi PLAN-007 (Dashboard)

Ringkasan perubahan yang sudah diterapkan ke `planning/07-dashboards-visualizations.md`:

| Bagian | Sebelum | Sesudah |
|---|---|---|
| TASK-701 langkah 3 | Indigo `#4338CA`, Cyan, Emerald, Amber, Rose | Blue ramp `#2563EB` / `#1D4ED8` / `#60A5FA` / `#93C5FD` + netral `#64748B` untuk seri pembanding; status tetap semantik |
| TASK-701 | — | Tooltip/grid memakai `--border`, teks sumbu `--muted` (Slate), bukan abu netral lama |
| TASK-703 | Komponen React rakitan sendiri | `WidgetCard` = shadcn `Card`; menu = `DropdownMenu`; `SaveFindingModal` = `Dialog` |
| §5 | "kartu putih (atau gelap)", "shadow token sm", EmptyState "ilustrasi" | Permukaan Cloud/putih + border, **tanpa shadow**, EmptyState ikon + kalimat (bukan ilustrasi) |
| §5 | Palet Indigo/Cyan/Emerald/Amber/Rose | Satu hue Analytics Blue + netral; hijau/kuning/merah hanya status |

---

## 9. Commit Plan

| # | Commit |
|---|---|
| 1 | `refactor(web): replace framed-sheet palette with cloud/cool-gray/analytics-blue tokens` |
| 2 | `refactor(web): move shell surfaces to the 30% cool gray and drop dark chrome` |
| 3 | `fix(web): use slate-600 for secondary text on cool gray surfaces` |
| 4 | `style(web): retint charts and primary actions to analytics blue` |
| 5 | `test(web): assert palette tokens resolve in the built stylesheet` |

Tidak commit bila build/test merah. Tidak commit otomatis. Tidak commit `docs/` (gitignored).

---

## 10. Verification Checklist

- [ ] `npm test` hijau (≥26).
- [ ] `npm run build` exit 0; CSS hasil build memuat `--accent: #2563EB` dan tidak memuat `chrome`.
- [ ] `lint.mjs --app apps/web/src` 0 FAIL.
- [ ] `impeccable detect --json apps/web/src` tanpa temuan.
- [ ] Kontras: Charcoal/Cloud 17.06:1, Slate/Cloud 4.55:1, Slate-600/Cool-Gray 6.15:1, Putih/Blue 5.17:1 — dicatat ulang dari token final.
- [ ] Tidak ada `#64748B` di atas `#E2E8F0`.
- [ ] Tidak ada biru sebagai teks di atas Cool Gray selain `#1D4ED8`.
- [ ] Maksimal satu tombol terisi per layar; satu nav aktif.
- [ ] Tidak ada shadow, gradient, glow (tetap seperti PLAN-012).
- [ ] Sidebar/topbar memakai Cool Gray, sheet memakai Cloud/putih.

---

## 11. Risks

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Slate `#64748B` dipasang di panel Cool Gray | Kontras 3.86:1 — gagal WCAG | TASK-1403 + cek otomatis di checklist |
| 30% Cool Gray terasa "kotor" bila dipakai sebagai latar area baca | Keterbacaan turun | Cool Gray hanya untuk chrome/panel/hairline, bukan area baca |
| Blue `#2563EB` di banyak tombol | Halaman terbaca biru, melampaui 10% | Maks satu tombol terisi per layar |
| Menghapus chrome gelap membalik keputusan OQ-4a yang baru disetujui | Desain berubah arah dua kali dalam satu sesi | Dicatat di §1.2 dan log keputusan; screenshot sebelum/sesudah dibandingkan |
| Token status tidak seragam antar plan | Plan 04/08 saling bertentangan | TASK-1407, P2, terpisah |
| Chart multi-series hanya satu hue | Seri sulit dibedakan | Ramp 4 langkah + netral; uji di layar analisis 3 lebar |

---

## 12. Definition of Done

- [ ] `:root` hanya berisi nilai dari palet §1.2 (+ token semantik status).
- [ ] `chrome.*` hilang dari CSS, Tailwind config, dan komponen.
- [ ] Permukaan memenuhi 60/30/10 sesuai §4.
- [ ] Aturan teks sekunder §3.1 ditegakkan dan diukur.
- [ ] Komponen shadcn mengikuti token baru tanpa palet default masuk.
- [ ] PLAN-007 direvisi (§8) dan PLAN-013 ditandai tergantikan.
- [ ] `npm test`, `npm run build`, `lint.mjs` hijau; `impeccable detect` bersih.
- [ ] `inspect.mjs` 6 layar × 3 lebar dijalankan atau dicatat sebagai belum tercakup.

---

## 13. As-Built

*(Diisi saat implementasi.)*

---

## 14. Log keputusan

| Waktu | Keputusan | Catatan |
|---|---|---|
| 2026-11-30 | Palet resmi: Cloud 60 / Cool Gray 30 / Analytics Blue 10, Charcoal, Slate | Ditetapkan pemilik produk |
| 2026-11-30 | Chrome gelap PLAN-013 dibatalkan | Tidak ada peran untuk graphite di rasio 60:30:10 |
| 2026-11-30 | Teal `#1b6c80` diganti `#2563EB` | Satu hue accent; chart ikut ramp biru |
| 2026-11-30 | Slate `#64748B` dilarang di permukaan Cool Gray | Terukur 3.86:1 |