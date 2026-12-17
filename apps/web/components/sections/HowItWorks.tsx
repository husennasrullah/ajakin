import { CheckIcon } from "@/components/CheckIcon";

const steps = [
  { n: 1, title: "Buat", text: "Pilih aplikasi, lalu isi judul dan detail yang dibutuhkan.", tint: "bg-lemon-tint text-lemon-text" },
  { n: 2, title: "Kirim link", text: "Bagikan link ke grup WhatsApp. Teman bisa mengisi dari HP masing-masing.", tint: "bg-mint-tint text-mint-text" },
  { n: 3, title: "Pantau bersama", text: "Lihat jawaban yang masuk. Pemegang link admin bisa menetapkan hasil atau menutup daftar.", tint: "bg-lilac-tint text-primary" },
];

const perks = ["Gratis", "Tanpa akun", "Buka di browser", "Bagikan via WhatsApp"];

export function HowItWorks() {
  return (
    <section id="cara" className="scroll-mt-4 bg-cream/50">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-3">
          <span className="soft-label">Cara kerja</span>
          <h2 className="soft-h2">Tiga langkah, selesai.</h2>
        </div>
        <ol className="flex flex-col gap-4 md:grid md:grid-cols-3 md:gap-8">
          {steps.map((s) => (
            <li key={s.n} className="flex min-w-0 items-start gap-3.5">
              <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-lg font-extrabold ${s.tint}`}>
                {s.n}
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-lg leading-tight font-extrabold">{s.title}</h3>
                <p className="mt-1 text-sm leading-normal text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {perks.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm font-semibold">
              <CheckIcon />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
