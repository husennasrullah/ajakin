import { ArrowRight } from "@bareng/ui";
import { MAIN_PRODUCT } from "@/lib/products";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-[1200px] px-6 pb-20">
      <div className="relative flex flex-wrap items-center justify-between gap-7 overflow-hidden rounded-[28px] bg-primary px-10 py-14 text-on-primary shadow-soft-lg max-sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -bottom-24 size-[260px] rounded-full bg-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 right-40 size-[160px] rounded-full bg-white/10" />
        <div className="relative flex min-w-0 flex-[1_1_360px] flex-col gap-2.5">
          <h2 className="soft-h2">Jadi, kapan nih kumpulnya?</h2>
          <p className="text-[17px] text-violet-soft">Bikin acara pertamamu, cuma butuh semenit.</p>
        </div>
        <a href={MAIN_PRODUCT.url ?? "#produk"} className="soft-btn relative h-[58px] bg-white px-7 text-[17px] text-primary shadow-soft hover:bg-lilac-tint">
          Buat acara sekarang
          <ArrowRight size={20} strokeWidth={2.6} />
        </a>
      </div>
    </section>
  );
}
