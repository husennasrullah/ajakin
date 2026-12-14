import { ArrowRight, CalendarIcon, CartIcon, UtensilsIcon, WheelIcon } from "@bareng/ui";
import { Swoosh } from "@/components/Swoosh";
import { PRODUCTS, type Product, type ProductKey } from "@/lib/products";

/** Each product keeps its own app's primary color. */
const LOOK: Record<
  ProductKey,
  { head: string; onHead: string; iconTile: string; chip: string; cta: string; icon: React.ReactNode }
> = {
  kapan: {
    head: "bg-primary",
    onHead: "text-white",
    iconTile: "text-primary",
    chip: "bg-lilac-tint text-primary",
    cta: "bg-primary text-white shadow-cta hover:bg-violet-deep",
    icon: <CalendarIcon size={28} strokeWidth={2.3} />,
  },
  sepakat: {
    head: "bg-coral",
    onHead: "text-ink",
    iconTile: "text-coral-deep",
    chip: "bg-peach-tint text-coral-deep",
    cta: "bg-coral text-ink shadow-cta-coral hover:bg-coral-deep hover:text-white",
    icon: <UtensilsIcon size={28} strokeWidth={2.3} />,
  },
  titip: {
    head: "bg-forest",
    onHead: "text-white",
    iconTile: "text-forest",
    chip: "bg-mint-tint text-forest",
    cta: "bg-forest text-white shadow-cta-forest hover:bg-forest-deep",
    icon: <CartIcon size={28} strokeWidth={2.3} />,
  },
  acakin: {
    head: "bg-magenta",
    onHead: "text-white",
    iconTile: "text-magenta",
    chip: "bg-pink-tint text-magenta",
    cta: "bg-magenta text-white shadow-cta-magenta hover:bg-magenta-deep",
    icon: <WheelIcon size={28} strokeWidth={2.3} />,
  },
};

function ProductCard({ product }: { product: Product }) {
  const look = LOOK[product.key];
  const live = product.url !== null;
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-[28px] bg-white shadow-soft-lg">
      <div className={`relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 overflow-hidden px-6 py-5 ${look.head} ${look.onHead}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-white/15" />
        <span className="relative flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className={`flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-soft-sm ${look.iconTile}`}>
            {look.icon}
          </span>
          <span className="text-[15px] font-bold whitespace-nowrap">{product.job}</span>
        </span>
        <span className="relative rounded-full bg-white px-3 py-1 text-xs font-bold whitespace-nowrap text-ink">
          {live ? "Siap dipakai" : "Segera hadir"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-6 pt-6 pb-6">
        <h3 className="font-display text-[32px] leading-none font-extrabold tracking-[-0.8px]">{product.name}</h3>
        <p className="text-base leading-normal text-muted">{product.desc}</p>
        <div className="mt-1 flex flex-col gap-2">
          <span className="text-xs font-bold tracking-[0.8px] text-faint uppercase">Cocok buat</span>
          <ul className="flex flex-wrap gap-2">
            {product.uses.map((u) => (
              <li key={u} className={`rounded-full px-3 py-1 text-[13px] font-semibold ${look.chip}`}>
                {u}
              </li>
            ))}
          </ul>
        </div>
        {live ? (
          <a href={product.url!} className={`soft-btn mt-auto h-[52px] text-base ${look.cta}`}>
            Buka {product.name}
            <ArrowRight size={18} strokeWidth={2.6} />
          </a>
        ) : (
          <span className="mt-auto flex h-[52px] items-center justify-center rounded-[14px] bg-ground-deep text-base font-bold text-muted">
            Segera hadir
          </span>
        )}
      </div>
    </li>
  );
}

export function Products() {
  return (
    <section id="produk" className="scroll-mt-4 bg-white">
      <div className="mx-auto flex max-w-[968px] flex-col gap-10 px-6 py-20">
        <div className="flex max-w-[680px] flex-col gap-4">
          <span className="soft-label">Produk</span>
          <h2 className="soft-h2">
            Biar chat grup nggak{" "}
            <span className="relative whitespace-nowrap">
              muter-muter.
              <Swoosh className="absolute -bottom-[0.14em] left-0 w-[95%]" />
            </span>
          </h2>
          <p className="text-base leading-[1.55] text-muted">
            Jadwal, pilihan tempat, titipan, dan hasil acakan mudah tercecer di chat. Pilih aplikasi yang pas supaya
            tiap urusan punya halaman sendiri.
          </p>
        </div>
        <ul className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.key} product={p} />
          ))}
        </ul>
      </div>
    </section>
  );
}
