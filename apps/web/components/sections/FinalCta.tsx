import { ArrowRight } from "@bareng/ui";
import { MAIN_PRODUCT } from "@/lib/products";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-[1160px] px-6 pb-[72px]">
      <div className="relative flex flex-wrap items-center justify-between gap-7 overflow-hidden rounded-[32px] border-[2.5px] border-ink bg-primary px-10 py-14 text-on-primary shadow-[6px_6px_0_var(--color-ink)] max-sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[60px] -bottom-[90px] size-[240px] rounded-full border-[2.5px] border-ink bg-lemon"
        />
        <div className="relative flex min-w-0 flex-[1_1_360px] flex-col gap-2.5">
          <h2 className="font-display text-[clamp(34px,4.4vw,52px)] leading-[1.02] font-extrabold tracking-[-1.5px]">
            Jadi, kapan nih kumpulnya?
          </h2>
          <p className="text-[17px] text-violet-soft">Bikin acara pertamamu, cuma butuh semenit.</p>
        </div>
        <a
          href={MAIN_PRODUCT.url ?? "#produk"}
          className="pop-btn relative h-[60px] bg-lemon px-7 text-[19px] text-ink"
        >
          Buat acara sekarang
          <ArrowRight size={20} strokeWidth={2.6} />
        </a>
      </div>
    </section>
  );
}
