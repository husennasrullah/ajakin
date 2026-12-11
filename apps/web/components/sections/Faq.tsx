import { PlusIcon } from "@bareng/ui";

const questions = [
  {
    q: "Beneran gratis?",
    a: "Iya. Buat acara, voting, dan daftar titipan sebanyak yang kamu mau.",
  },
  {
    q: "Teman-teman harus daftar atau install aplikasi?",
    a: "Nggak. Cukup buka link dari WhatsApp di browser HP, tulis nama, lalu isi.",
  },
  {
    q: "Siapa yang bisa ngubah atau nutup acaranya?",
    a: "Cuma yang pegang link admin. Link itu muncul sekali waktu kamu membuat acara, jadi simpan baik-baik.",
  },
  {
    q: "Datanya disimpan berapa lama?",
    a: "Acara otomatis dihapus 90 hari setelah dibuat.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-wrap gap-10 px-6 py-20">
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
        <span className="soft-label">FAQ</span>
        <h2 className="soft-h2">Yang sering ditanya</h2>
      </div>
      <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
        {questions.map((item, i) => (
          <details key={item.q} open={i === 0} className="group rounded-[18px] border-[1.5px] border-line bg-white px-5 py-[18px] shadow-soft-sm open:shadow-soft">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
              <PlusIcon size={18} className="shrink-0 text-primary transition-transform group-open:rotate-45" />
            </summary>
            <p className="mt-2.5 text-[15px] leading-[1.55] text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
