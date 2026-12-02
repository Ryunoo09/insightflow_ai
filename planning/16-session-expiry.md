# PLAN-016 — Absolute One-Hour Session

> **Status:** Implemented (2026-12-02; TASK-1601..1604). TASK-1605 is a deploy step.
> **Sumber kebutuhan:** keputusan pemilik produk, 2026-12-02. Login berlaku **1 jam absolut** sejak login; setelah itu user logout otomatis dan harus login ulang.
> **Menggantikan:** perilaku sesi PLAN-003 (refresh 14 hari sliding).

## 1. Overview

| Field | Value |
|---|---|
| Plan ID | PLAN-016 |
| Name | Absolute One-Hour Session Expiry |
| Priority | P1 |
| Complexity | Medium |
| Status | Done |
| Dependencies | PLAN-003 (auth), PLAN-015 (landing refresh) |

Sesi sekarang memakai refresh token 14 hari yang **sliding**: setiap rotasi membuat expiry baru `now + TTL`. User aktif tidak pernah logout. Kebutuhan baru: sesi berumur tetap **1 jam sejak login**, tidak diperpanjang rotasi.

## 2. Behaviour Contract

| Kejadian | Hasil |
|---|---|
| Login/OTP/Google sukses | Refresh token expiry = `login_time + 1 jam` |
| Refresh sebelum 1 jam | Rotasi token baru dengan expiry **sama** (warisan family), access token baru 15 menit |
| Refresh setelah 1 jam | `401 AUTH_REFRESH_INVALID`; cookie dihapus |
| User diam di `/app` sampai 1 jam | Timer klien membersihkan sesi dan mengarahkan ke `/login` |
| Buka `/` dengan sesi valid | Refresh background → `/app` |
| Buka `/` setelah 1 jam | Refresh gagal → tetap landing |
| Logout manual | Semua perilaku lama tidak berubah |

Access token tetap 15 menit (`AccessTokenTTL`), selalu lebih pendek dari sesi, sehingga tidak ada access token hidup melewati batas 1 jam.

## 3. Implementation Tasks

### Task ID: TASK-1601
**Task Name:** Absolute expiry di service auth
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | — |

**Steps:**
1. `token.RefreshTokenTTL` menjadi `1 * time.Hour` dengan komentar bahwa ini umur sesi absolut.
2. `issueSession` menerima `expires time.Time`; pemanggil login/Google mengirim `now + TTL`.
3. `Refresh` mengirim `row.ExpiresAt.Time` sebagai expiry token baru, bukan `now + TTL`.

**Expected Files:** `apps/api/internal/platform/token/refresh.go`, `apps/api/internal/modules/auth/service.go`, `apps/api/internal/modules/auth/google.go`.

**Acceptance:** rotasi tidak memperpanjang expiry; token kedaluwarsa ditolak.

---

### Task ID: TASK-1602
**Task Name:** Kontrak `session_expires_at`
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1601 |

**Steps:**
1. Respons `POST /auth/otp/verify` dan `POST /auth/refresh` menyertakan `session_expires_at` (RFC3339 UTC) dari `session.RefreshExpires`.
2. Kontrak ini yang dipakai klien untuk timer; tidak menebak dari jam browser.

**Expected Files:** `apps/api/internal/modules/auth/handler.go`.

**Acceptance:** kedua respons memuat field; nilainya sama sebelum dan sesudah rotasi.

---

### Task ID: TASK-1603
**Task Name:** Timer logout di web
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1602 |

**Steps:**
1. `AuthState` menyimpan `sessionExpiresAt` (epoch ms) dan mengisinya dari `session_expires_at`.
2. `refreshSession()` menyimpan expiry hasil rotasi.
3. Hook `useSessionExpiry` di `AppShell`: timer sampai expiry, cek ulang saat `visibilitychange`, lalu `clear()`, `queryClient.clear()`, `navigate("/login", { replace: true })`.
4. Timer dibersihkan saat unmount dan menghormati StrictMode.

**Expected Files:** `apps/web/src/features/auth/store.ts`, `apps/web/src/lib/api.ts`, `apps/web/src/features/auth/useSessionExpiry.ts`, `apps/web/src/features/workspaces/components/AppShell.tsx`, `apps/web/src/features/auth/pages/VerifyOtpPage.tsx`.

**Acceptance:** pada detik expiry, halaman `/app` kembali ke `/login`; reload setelah expiry tetap ditolak.

---

### Task ID: TASK-1604
**Task Name:** Test & verifikasi
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1601..1603 |

**Steps:**
1. Test Go: rotasi mempertahankan expiry family.
2. Test web: `LandingPage` redirect hanya saat refresh sukses; timer store membersihkan sesi.
3. `go test ./...`, `npm run typecheck`, `npm run build`, `npm test`.

**Acceptance:** semua perintah hijau; tidak ada sesi yang hidup lebih dari 1 jam.

---

### Task ID: TASK-1605
**Task Name:** Pencabutan token lama
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Planned |
| Dependencies | TASK-1601 |

**Steps:**
1. Saat deploy, cabut seluruh refresh token lama (14 hari) agar aturan 1 jam berlaku untuk semua sesi.
2. Dev: boleh truncate `refresh_tokens`.

**Acceptance:** tidak ada token 14 hari yang masih diterima setelah deploy.

## 4. Security Notes

- Batas 1 jam adalah kontrol server, bukan hanya UI. Timer klien hanya mempercepat UX.
- `session_expires_at` bukan rahasia; tidak berisi token.
- Refresh tetap dirotasi dan reuse detection tetap aktif.
- Token lama dicabut agar perubahan TTL tidak menyisakan sesi panjang.

## 5. Risks & Open Questions

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Hanya mengubah TTL tanpa mewarisi expiry | Sesi tetap sliding | Rotasi memakai `row.ExpiresAt` |
| Timer klien di tab background di-throttle | Logout terlihat terlambat | Cek ulang pada `visibilitychange` + refresh 401 |
| Token 14 hari yang beredar | Sesi lama tetap hidup | TASK-1605 |
| Jam klien salah | Timer terlalu cepat/lambat | Timer memakai `session_expires_at` server; server tetap otoritatif |

## 6. Out of Scope

- "Ingat saya" / sesi panjang opsional.
- Perpanjangan sesi oleh aktivitas.
- Logout otomatis karena idle terpisah dari batas absolut.
