import { CheckIcon } from "@/components/CheckIcon";

const steps = [
  { n: 1, title: "Buat", text: "Kasih judul dan pilihan: tanggal, opsi voting, atau daftar barang. Nggak perlu akun.", tint: "bg-lemon-tint text-lemon-text" },
  { n: 2, title: "Kirim link", text: "Bagikan ke grup WhatsApp. Teman cukup buka link dan tulis nama.", tint: "bg-mint-tint text-mint-text" },
  { n: 3, title: "Beres bareng", text: "Hasilnya langsung kelihatan semua orang. Yang bikin tinggal fix-kan.", tint: "bg-lilac-tint text-primary" },
];

const perks = ["Gratis", "Tanpa akun", "Tanpa install", "Enak dibuka di HP"];

export function HowItWorks() {
  return (
    <section id="cara" className="scroll-mt-4 bg-cream/50">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-20">
        <div className="flex flex-col gap-4">
          <span className="soft-label">Cara kerja</span>
          <h2 className="soft-h2">Tiga langkah, selesai.</h2>
        </div>
        <ol className="flex flex-wrap gap-5">
          {steps.map((s) => (
            <li key={s.n} className="soft-card flex min-w-0 flex-[1_1_280px] flex-col gap-3 p-7">
              <span aria-hidden="true" className={`flex size-12 items-center justify-center rounded-full font-display text-2xl font-extrabold ${s.tint}`}>
                {s.n}
              </span>
              <h3 className="font-display text-[22px] font-extrabold">{s.title}</h3>
              <p className="text-base leading-normal text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {perks.map((p) => (
            <li key={p} className="flex items-center gap-2 text-[15px] font-semibold">
              <CheckIcon />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
