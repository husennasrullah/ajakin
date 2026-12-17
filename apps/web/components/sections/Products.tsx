import Image from "next/image";
import { ArrowRight, BagIcon, CalendarIcon, CartIcon, PlusIcon, UsersIcon, UtensilsIcon, WheelIcon } from "@bareng/ui";
import { ProductRail } from "@/components/ProductRail";
import { Swoosh } from "@/components/Swoosh";
import { PRODUCTS, type Product, type ProductKey } from "@/lib/products";

/** Each product keeps its own app's primary color. */
const LOOK: Record<
  ProductKey,
  { head: string; onHead: string; iconTile: string; chip: string; cta: string; Icon: typeof CalendarIcon }
> = {
  kapan: {
    head: "bg-primary",
    onHead: "text-on-primary",
    iconTile: "text-primary",
    chip: "bg-lilac-tint text-primary",
    cta: "bg-primary text-on-primary shadow-cta hover:bg-violet-deep",
    Icon: CalendarIcon,
  },
  sepakat: {
    head: "bg-coral",
    onHead: "text-night",
    iconTile: "text-tone-coral",
    chip: "bg-peach-tint text-tone-coral",
    cta: "bg-coral text-night shadow-cta-coral hover:bg-coral-deep hover:text-white",
    Icon: UtensilsIcon,
  },
  titip: {
    head: "bg-forest",
    onHead: "text-white",
    iconTile: "text-tone-green",
    chip: "bg-mint-tint text-tone-green",
    cta: "bg-forest text-white shadow-cta-forest hover:bg-forest-deep",
    Icon: CartIcon,
  },
  acakin: {
    head: "bg-magenta",
    onHead: "text-white",
    iconTile: "text-tone-pink",
    chip: "bg-pink-tint text-tone-pink",
    cta: "bg-magenta text-white shadow-cta-magenta hover:bg-magenta-deep",
    Icon: WheelIcon,
  },
  patungan: {
    head: "bg-honey",
    onHead: "text-night",
    iconTile: "text-ink",
    chip: "bg-cream-tint text-ink",
    cta: "bg-honey text-night shadow-cta-honey hover:bg-honey-deep",
    Icon: BagIcon,
  },
  ikutan: {
    head: "bg-ikutan-blue",
    onHead: "text-white",
    iconTile: "text-tone-blue",
    chip: "bg-blue-tint text-tone-blue",
    cta: "bg-ikutan-blue text-white shadow-cta-ikutan hover:bg-ikutan-blue-deep",
    Icon: UsersIcon,
  },
};

/** Phones: --o/--a/--q come from ProductRail; side cards sink, tilt outward and shrink, so the row follows an arc. */
const RAIL_CARD =
  "flex w-[72vw] max-w-[300px] shrink-0 snap-center flex-col overflow-hidden rounded-[24px] max-md:origin-bottom max-md:[opacity:calc(1_-_var(--a,0)*0.35)] max-md:[transform:translateY(calc(var(--q,0)*38px))_rotate(calc(var(--o,0)*8deg))_scale(calc(1_-_var(--a,0)*0.08))] max-md:will-change-transform md:w-auto md:max-w-none md:min-w-0";

function ProductCard({ product, centered }: { product: Product; centered: boolean }) {
  const look = LOOK[product.key];
  const live = product.url !== null;
  return (
    <li className={`${RAIL_CARD} bg-surface shadow-soft-lg ${centered ? "md:col-span-2 md:mx-auto md:w-[calc(50%-12px)]" : ""}`}>
      <div className={`relative flex flex-wrap items-center justify-between gap-x-2 gap-y-2 overflow-hidden px-5 py-4 ${look.head} ${look.onHead}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-white/15" />
        <span className="relative flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-2xl bg-surface shadow-soft-sm md:size-12 ${look.iconTile}`}>
            <look.Icon size={28} strokeWidth={2.3} />
          </span>
          <span className="text-[13px] font-bold whitespace-nowrap min-[360px]:text-sm">{product.job}</span>
        </span>
        <span className="relative rounded-full bg-surface px-2 py-1 text-[10px] font-bold whitespace-nowrap text-ink min-[360px]:px-2.5 min-[360px]:text-[11px]">
          {live ? "Siap dipakai" : "Segera hadir"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-5 pt-5 pb-5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[27px] leading-none font-extrabold tracking-[-0.8px]">{product.name}</h3>
            <p className="mt-2.5 text-sm leading-normal text-muted">{product.desc}</p>
          </div>
          <Image src={`/mascots/${product.key}.png`} alt="" width={88} height={88} className="h-[88px] w-[88px] shrink-0 object-contain" />
        </div>
        <div className="mt-1 flex flex-col gap-2">
          <span className="text-xs font-bold tracking-[0.8px] text-faint uppercase">Cocok buat</span>
          <ul className="flex flex-wrap gap-2">
            {product.uses.map((u) => (
              <li key={u} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${look.chip}`}>
                {u}
              </li>
            ))}
          </ul>
        </div>
        {live ? (
          <a href={product.url!} className={`soft-btn mt-auto h-12 text-sm ${look.cta}`}>
            Buka {product.name}
            <ArrowRight size={18} strokeWidth={2.6} />
          </a>
        ) : (
          <span className="mt-auto flex h-12 items-center justify-center rounded-[14px] bg-ground-deep text-sm font-bold text-muted">
            Segera hadir
          </span>
        )}
      </div>
    </li>
  );
}

/** Marks that more apps are coming. Not a product: no link, and not in the picker or footer. */
function ComingSoonCard() {
  return (
    <li
      className={`${RAIL_CARD} items-center justify-center gap-4 border-2 border-dashed border-violet-soft bg-ground-deep/60 px-6 py-8 text-center md:col-span-2 md:flex-row md:gap-6 md:text-left lg:col-span-3`}
    >
      <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-soft-sm">
        <PlusIcon size={28} strokeWidth={2.6} />
      </span>
      <div className="flex min-w-0 flex-col items-center gap-2 md:items-start">
        <span className="rounded-full bg-lemon-tint px-3 py-1 text-[11px] font-bold tracking-[0.8px] text-lemon-text uppercase">Segera hadir</span>
        <h3 className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.6px]">Aplikasi berikutnya</h3>
        <p className="max-w-[320px] text-sm leading-normal text-muted">Masih ada urusan bareng lain yang lagi kami siapkan.</p>
      </div>
    </li>
  );
}

export function Products() {
  return (
    <section id="produk" className="scroll-mt-4 bg-page">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-8 px-5 py-14 lg:py-16">
        <div className="flex max-w-[680px] flex-col gap-4">
          <span className="soft-label">Produk</span>
          <h2 className="soft-h2">
            Biar chat grup nggak{" "}
            <span className="relative whitespace-nowrap">
              muter-muter.
              <Swoosh className="absolute -bottom-[0.14em] left-0 w-[95%]" />
            </span>
          </h2>
          <p className="text-sm leading-[1.55] text-muted">
            Jadwal, peserta, pilihan tempat, titipan, acakan, dan tagihan mudah tercecer di chat. Pilih aplikasi yang pas supaya
            tiap urusan punya halaman sendiri.
          </p>
        </div>
        <ProductRail
          items={PRODUCTS.map((p) => {
            const look = LOOK[p.key];
            return {
              key: p.key,
              name: p.name,
              icon: <look.Icon size={24} strokeWidth={2.3} />,
              active: `${look.head} ${look.onHead}`,
              idle: `${look.chip}`,
            };
          })}
        >
          {PRODUCTS.map((p, index) => (
            <ProductCard key={p.key} product={p} centered={PRODUCTS.length % 2 === 1 && index === PRODUCTS.length - 1} />
          ))}
          <ComingSoonCard />
        </ProductRail>
      </div>
    </section>
  );
}
