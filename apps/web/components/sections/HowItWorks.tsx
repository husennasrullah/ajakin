const steps = [
  {
    n: 1,
    title: "Buat",
    text: "Kasih judul dan pilihan: tanggal, opsi voting, atau daftar barang. Nggak perlu akun.",
    style: "bg-lemon -rotate-4",
  },
  {
    n: 2,
    title: "Kirim link",
    text: "Bagikan ke grup WhatsApp. Teman cukup buka link dan tulis nama.",
    style: "bg-mint rotate-3",
  },
  {
    n: 3,
    title: "Beres bareng",
    text: "Hasilnya langsung kelihatan semua orang. Yang bikin tinggal fix-kan.",
    style: "bg-coral -rotate-2",
  },
];

const perks = ["Gratis", "Tanpa akun", "Tanpa install", "Enak dibuka di HP"];

export function HowItWorks() {
  return (
    <section id="cara" className="mx-auto flex max-w-[1160px] scroll-mt-4 flex-col gap-10 px-6 py-[88px]">
      <h2 className="font-display text-[clamp(34px,4.4vw,52px)] leading-[1.02] font-extrabold tracking-[-1.5px]">
        Tiga langkah, selesai.
      </h2>
      <ol className="flex flex-wrap gap-6">
        {steps.map((s) => (
          <li key={s.n} className="flex min-w-0 flex-[1_1_280px] flex-col gap-3">
            <span
              aria-hidden="true"
              className={`flex size-16 items-center justify-center rounded-[20px] border-[2.5px] border-ink font-display text-[32px] font-extrabold shadow-pop-md ${s.style}`}
            >
              {s.n}
            </span>
            <h3 className="font-display text-2xl font-extrabold">{s.title}</h3>
            <p className="text-base leading-normal text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-2.5">
        {perks.map((p) => (
          <li key={p} className="rounded-full border-2 border-ink bg-white px-3.5 py-2 text-sm font-bold">
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}
