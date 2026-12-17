import { PlusIcon } from "@bareng/ui";

const questions = [
  {
    q: "Barengin gratis?",
    a: "Iya. Semua aplikasinya, dari jadwal, voting, titipan, acakan, patungan, sampai pendaftaran, bisa dipakai tanpa biaya.",
  },
  {
    q: "Teman harus daftar dulu?",
    a: "Nggak. Mereka cukup buka link di browser HP, isi nama, lalu ikut mengisi.",
  },
  {
    q: "Siapa yang mengelola hasilnya?",
    a: "Pemegang link admin, misalnya untuk menetapkan tanggal, menutup voting, mengocok undian, atau menutup pendaftaran. Simpan link admin setelah membuatnya.",
  },
  {
    q: "Berapa lama link bisa dipakai?",
    a: "Link berlaku 90 hari sejak dibuat. Setelah itu, halamannya kedaluwarsa.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto flex max-w-[1080px] scroll-mt-4 flex-wrap gap-8 px-5 py-12">
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
        <span className="soft-label">FAQ</span>
        <h2 className="soft-h2">Yang sering ditanya</h2>
      </div>
      <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
        {questions.map((item, i) => (
          <details key={item.q} open={i === 0} className="group rounded-[18px] border-[1.5px] border-line bg-surface px-5 py-4 shadow-soft-sm open:shadow-soft">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
              <PlusIcon aria-hidden="true" size={18} className="shrink-0 text-primary transition-transform group-open:rotate-45 motion-reduce:transition-none" />
            </summary>
            <p className="mt-2.5 text-sm leading-[1.55] text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
