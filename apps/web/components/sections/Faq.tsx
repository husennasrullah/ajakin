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
    <section id="faq" className="mx-auto flex max-w-[1160px] scroll-mt-4 flex-wrap gap-10 px-6 pb-[88px]">
      <h2 className="min-w-0 flex-[1_1_280px] font-display text-[clamp(34px,4.4vw,52px)] leading-[1.02] font-extrabold tracking-[-1.5px]">
        Yang sering ditanya
      </h2>
      <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
        {questions.map((item, i) => (
          <details key={item.q} open={i === 0} className="rounded-[20px] border-[2.5px] border-ink bg-white px-5 py-[18px]">
            <summary className="cursor-pointer list-none font-display text-[19px] font-extrabold [&::-webkit-details-marker]:hidden">
              {item.q}
            </summary>
            <p className="mt-2.5 text-[15px] leading-[1.55] text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
