import { ArrowRight, Check } from "@bareng/ui";
import { MAIN_PRODUCT } from "@/lib/products";

const chip = "self-start rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-[0.6px] uppercase";
const card =
  "absolute flex flex-col border-[2.5px] border-ink bg-white shadow-pop-lg rounded-[24px] max-sm:relative max-sm:inset-auto max-sm:w-auto";

/** Decorative mini cards, one per product. Hidden from assistive tech: they only repeat the products below. */
function Collage() {
  return (
    <div
      aria-hidden="true"
      className="relative min-h-[440px] min-w-0 flex-[1_1_380px] max-sm:flex max-sm:min-h-0 max-sm:flex-col max-sm:gap-[18px]"
    >
      <div className={`${card} top-2.5 left-[4%] w-[270px] -rotate-4 gap-1.5 bg-lemon p-[18px]`}>
        <span className={`${chip} bg-primary text-white`}>Kapan Nih?</span>
        <span className="font-display text-[30px] leading-none font-extrabold tracking-[-1px]">Sabtu, 16 Jan</span>
        <span className="font-display text-lg font-extrabold">pukul 19.00</span>
        <span className="text-[13px] font-bold">7 dari 9 orang bisa</span>
      </div>

      <div className={`${card} top-[120px] right-[2%] w-[260px] rotate-3 gap-2.5 p-4`}>
        <span className={`${chip} border-2 border-ink bg-coral text-ink`}>Sepakat</span>
        <span className="font-display text-[19px] font-extrabold">Makan di mana?</span>
        <div className="flex flex-col gap-[7px] text-[13px] font-semibold">
          <div className="flex justify-between">
            <span>Bakso Pak Kumis</span>
            <span>5</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-[5px] bg-ground">
            <div className="h-full w-[71%] bg-coral" />
          </div>
          <div className="flex justify-between">
            <span>Sate Taichan</span>
            <span>2</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-[5px] bg-ground">
            <div className="h-full w-[29%] bg-coral" />
          </div>
        </div>
      </div>

      <div className={`${card} top-[300px] left-[2%] w-[270px] -rotate-[1.5deg] gap-[9px] p-4`}>
        <span className={`${chip} border-2 border-ink bg-mint text-ink`}>Titip</span>
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="flex size-[22px] items-center justify-center rounded-[7px] border-2 border-ink bg-mint">
            <Check size={14} strokeWidth={3.2} />
          </span>
          <span className="flex-1 text-faint line-through">Indomie goreng ×2</span>
          <span className="text-xs text-faint">Sari</span>
        </div>
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="size-[22px] rounded-[7px] border-2 border-ink bg-white" />
          <span className="flex-1">Susu UHT 1 L</span>
          <span className="text-xs text-faint">Dimas</span>
        </div>
      </div>

      <div className="absolute right-[12%] bottom-1.5 size-[46px] rotate-[18deg] rounded-[14px] border-[2.5px] border-ink bg-primary max-sm:hidden" />
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative mx-auto flex max-w-[1160px] flex-wrap items-center gap-14 px-6 pt-10 pb-[88px]">
      <div aria-hidden="true" className="pointer-events-none absolute -top-[170px] -right-[140px] size-[460px] rounded-full bg-lemon" />

      <div className="relative flex min-w-0 flex-[1_1_440px] flex-col gap-[22px]">
        <span className="-rotate-2 self-start rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-extrabold tracking-[0.6px] text-lemon uppercase">
          Tanpa daftar · tanpa install
        </span>
        <h1 className="font-display text-[clamp(44px,5.4vw,72px)] leading-[0.98] font-extrabold tracking-[-2.5px]">
          Urusan bareng,
          <br />
          tanpa ribet.
        </h1>
        <p className="max-w-[520px] text-lg leading-[1.55] text-muted">
          Cari tanggal kumpul, voting tempat makan, sampai titip belanjaan. Kirim satu link ke grup WhatsApp, semua orang
          langsung bisa ikut isi.
        </p>
        <div className="mt-1 flex flex-wrap gap-3.5">
          <a
            href={MAIN_PRODUCT.url ?? "#produk"}
            className="pop-btn h-[58px] bg-primary px-[26px] text-lg text-on-primary"
          >
            Cari tanggal kumpul
            <ArrowRight size={20} strokeWidth={2.6} />
          </a>
          <a href="#cara" className="pop-btn h-[58px] bg-white px-[22px] text-lg">
            Gimana caranya?
          </a>
        </div>
      </div>

      <Collage />
    </section>
  );
}
