import { PlusIcon } from "@bareng/ui";

const questions = [
  {
    q: "Barengin gratis?",
    a: "Iya. Kamu bisa membuat jadwal, voting, dan daftar titipan tanpa biaya.",
  },
  {
    q: "Teman harus daftar dulu?",
    a: "Nggak. Mereka cukup buka link di browser HP, isi nama, lalu ikut mengisi.",
  },
  {
    q: "Siapa yang mengelola hasilnya?",
    a: "Pemegang link admin bisa menetapkan tanggal, menutup voting, atau menutup daftar titipan. Simpan link admin setelah membuatnya.",
  },
  {
    q: "Berapa lama link bisa dipakai?",
    a: "Link berlaku 90 hari sejak dibuat. Setelah itu, halamannya kedaluwarsa.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-wrap gap-10 px-6 py-16">
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
        <span className="soft-label">FAQ</span>
        <h2 className="soft-h2">Yang sering ditanya</h2>
      </div>
      <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
        {questions.map((item, i) => (
          <details key={item.q} open={i === 0} className="group rounded-[18px] border-[1.5px] border-line bg-white px-5 py-[18px] shadow-soft-sm open:shadow-soft">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
              <PlusIcon aria-hidden="true" size={18} className="shrink-0 text-primary transition-transform group-open:rotate-45 motion-reduce:transition-none" />
            </summary>
            <p className="mt-2.5 text-[15px] leading-[1.55] text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
