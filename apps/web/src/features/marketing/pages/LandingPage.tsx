import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Button } from "../../../components/ui";
import { refreshSession } from "../../../lib/api";
import { useAuthStore } from "../../auth/store";
import { Faq } from "../components/Faq";
import { PageMeta } from "../components/PageMeta";

const DESCRIPTION =
  "Unggah CSV atau XLSX, ajukan pertanyaan dengan bahasa sehari-hari, dan dapatkan angka yang dihitung langsung dari data Anda beserta bukti perhitungannya.";

export function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // One background refresh detects an existing session without blocking the
  // page. The readable hint cookie is only set by the API on login/refresh, so
  // anonymous visitors make no request and see no 401 in the console.
  useEffect(() => {
    if (useAuthStore.getState().accessToken) {
      navigate("/app", { replace: true });
      return;
    }
    if (!document.cookie.includes("if_session=")) return;
    let cancelled = false;
    void refreshSession().then((ok) => {
      if (!cancelled && ok && location.pathname === "/") navigate("/app", { replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [navigate, location.pathname]);

  return (
    <div className="min-h-screen bg-ground text-foreground">
      <PageMeta title="InsightFlow AI — Analisis data tanpa SQL" description={DESCRIPTION} />

      <header className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2 text-base font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-control)] bg-accent text-[13px] font-semibold text-primary-foreground">
            IF
          </span>
          InsightFlow AI
        </Link>
        <Link
          to="/login"
          className="text-sm font-medium text-muted-strong transition-colors duration-200 hover:text-foreground"
        >
          Masuk
        </Link>
      </header>

      <main>
        <section aria-labelledby="hero-heading" className="mx-auto w-full max-w-[1280px] px-6 pb-16 pt-10 sm:pb-24 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
            <div>
              <h1
                id="hero-heading"
                className="max-w-[16ch] text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[44px]"
              >
                Analisis data tanpa menulis SQL.
              </h1>
              <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-muted-foreground">{DESCRIPTION}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button asChild>
                  <Link to="/register">Coba Gratis</Link>
                </Button>
                <Link
                  to="/login"
                  className="text-sm font-medium text-accent-ink transition-colors duration-200 hover:underline"
                >
                  Sudah punya akun? Masuk
                </Link>
              </div>
            </div>

            <figure className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface-raised">
              <img
                src="/preview/analysis.png"
                alt="Halaman analisis InsightFlow AI: pertanyaan bahasa sehari-hari, jawaban ringkas, chart donat, dan panel rencana serta bukti perhitungan."
                width={788}
                height={820}
                className="block h-auto w-full"
              />
            </figure>
          </div>
        </section>

        <section aria-labelledby="pillars-heading" className="mx-auto w-full max-w-[1280px] px-6 pb-16 sm:pb-24">
          <div className="rounded-[var(--radius-sheet)] border border-border bg-surface-raised p-6 sm:p-10">
            <h2 id="pillars-heading" className="max-w-[24ch] text-2xl font-semibold sm:text-3xl">
              Tiga alasan hasilnya bisa dipercaya
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              <div>
                <h3 className="text-base font-semibold">Akurat</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Angka dihitung DuckDB dari file Anda. Model bahasa tidak menghitung dan tidak mengarang nilai.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold">Transparan</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Setiap jawaban menyertakan plan, kolom, filter, dan jumlah baris yang dipindai.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold">Aman</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Data terpisah per workspace. Setiap permintaan diperiksa keanggotaannya di server.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="bg-active">
          <div className="mx-auto w-full max-w-[1280px] px-6 py-16 sm:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
              <div>
                <h2 id="steps-heading" className="text-2xl font-semibold text-foreground sm:text-3xl">
                  Cara kerjanya
                </h2>
                <ol className="mt-8 space-y-6">
                  <li>
                    <h3 className="text-base font-semibold">1. Unggah dataset</h3>
                    <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-strong">
                      CSV atau XLSX. Sistem membaca tipe kolom dan menandai masalah kualitas data.
                    </p>
                  </li>
                  <li>
                    <h3 className="text-base font-semibold">2. Tanya dengan bahasa sehari-hari</h3>
                    <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-strong">
                      Pertanyaan diterjemahkan menjadi plan analitik yang divalidasi sebelum dijalankan.
                    </p>
                  </li>
                  <li>
                    <h3 className="text-base font-semibold">3. Simpan temuan</h3>
                    <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-strong">
                      Jadikan chart sebagai widget dashboard agar bisa dibuka dan dihitung ulang.
                    </p>
                  </li>
                </ol>
              </div>

              <figure className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface-raised">
                <img
                  src="/preview/dashboard.png"
                  alt="Dashboard InsightFlow AI berisi widget chart batang dan donat dari hasil analisis dataset penjualan."
                  width={1204}
                  height={820}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full"
                />
              </figure>
            </div>
          </div>
        </section>

        <Faq />
      </main>

      <footer className="mx-auto w-full max-w-[1280px] px-6 pb-10 pt-4">
        <div className="flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-2xl font-semibold">InsightFlow AI</p>
            <p className="mt-1 text-sm text-muted-foreground">Analitik data untuk tim non-teknis.</p>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <Link to="/login" className="font-medium text-muted-strong transition-colors duration-200 hover:text-foreground">
              Masuk
            </Link>
            <Link to="/register" className="font-medium text-accent-ink transition-colors duration-200 hover:underline">
              Daftar
            </Link>
            <span className="text-muted-foreground">© {new Date().getFullYear()} InsightFlow AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
