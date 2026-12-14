import { ArrowRight } from "@bareng/ui";
import { MAIN_PRODUCT } from "@/lib/products";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-[1080px] px-5 pb-12">
      <div className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[24px] bg-primary px-7 py-8 text-on-primary shadow-soft-lg max-sm:px-5">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -bottom-24 size-[260px] rounded-full bg-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 right-40 size-[160px] rounded-full bg-white/10" />
        <div className="relative flex min-w-0 flex-[1_1_360px] flex-col gap-2.5">
          <h2 className="soft-h2">Jadi, kapan nih kumpulnya?</h2>
          <p className="text-sm text-violet-soft">Buat pilihan tanggal, bagikan link, lalu lihat waktu yang cocok untuk grupmu.</p>
        </div>
        <a href={MAIN_PRODUCT.url ?? "#produk"} className="soft-btn relative h-12 bg-white px-6 text-sm text-primary shadow-soft hover:bg-lilac-tint">
          Buat jadwal kumpul
          <ArrowRight size={20} strokeWidth={2.6} />
        </a>
      </div>
    </section>
  );
}
