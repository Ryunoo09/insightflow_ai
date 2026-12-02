const QUESTIONS = [
  {
    question: "Di mana data saya disimpan?",
    answer:
      "File sumber dan Parquet tersimpan di penyimpanan server workspace Anda; metadata disimpan di PostgreSQL.",
  },
  {
    question: "Apakah isi data dikirim ke LLM?",
    answer:
      "Tidak. LLM hanya menerima pertanyaan, nama kolom, tipe data, dan jumlah baris. Isi baris tidak dikirim.",
  },
  {
    question: "Siapa yang bisa melihat dataset?",
    answer: "Hanya anggota workspace. Otorisasi dicek di server pada setiap permintaan.",
  },
  {
    question: "Bagaimana cara menghapus data?",
    answer:
      "Hapus dataset dari halaman Dataset. Data langsung disembunyikan dan file dihapus otomatis setelah masa tenggang 7 hari.",
  },
  {
    question: "Apakah angkanya bisa diperiksa?",
    answer:
      "Angka dihitung dari data, bukan ditulis model. Panel bukti menampilkan plan, kolom, filter, dan jumlah baris yang dipindai.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-[1280px] px-6 py-16 sm:py-24">
      <h2 id="faq-heading" className="text-2xl font-semibold sm:text-3xl">
        Pertanyaan umum
      </h2>
      <div className="mt-8 max-w-[820px]">
        {QUESTIONS.map((item) => (
          <details key={item.question} className="group py-4">
            <summary className="cursor-pointer text-base font-medium marker:text-accent-ink">
              {item.question}
            </summary>
            <p className="mt-2 max-w-[70ch] text-sm text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
