import { ArrowRight, CalendarIcon, CartIcon, UtensilsIcon } from "@bareng/ui";
import { Swoosh } from "@/components/Swoosh";
import { PRODUCTS, type Product, type ProductKey } from "@/lib/products";

const LOOK: Record<ProductKey, { card: string; badge: string; icon: React.ReactNode }> = {
  kapan: { card: "bg-lilac-tint", badge: "bg-lilac-blob text-primary", icon: <CalendarIcon size={30} strokeWidth={2.2} /> },
  sepakat: { card: "bg-peach-tint", badge: "bg-coral-soft text-coral-deep", icon: <UtensilsIcon size={30} strokeWidth={2.2} /> },
  titip: { card: "bg-mint-tint", badge: "bg-mint-soft text-mint-text", icon: <CartIcon size={30} strokeWidth={2.2} /> },
};

function ProductCard({ product }: { product: Product }) {
  const look = LOOK[product.key];
  const body = (
    <>
      <span aria-hidden="true" className={`flex size-[60px] items-center justify-center rounded-full ${look.badge}`}>
        {look.icon}
      </span>
      <h3 className="mt-2 font-display text-[22px] font-extrabold tracking-[-0.4px]">{product.job}</h3>
      <p className="text-[15px] leading-normal text-muted">{product.short}</p>
      <span className="mt-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-2 text-sm font-bold">
        <span className="whitespace-nowrap">{product.name}</span>
        {product.url ? (
          <ArrowRight size={16} strokeWidth={2.6} className="transition-transform group-hover:translate-x-0.5" />
        ) : (
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-muted">Segera hadir</span>
        )}
      </span>
    </>
  );
  const cls = `group flex h-full min-w-0 flex-col gap-2 rounded-[22px] p-6 ${look.card}`;
  return (
    <li className="min-w-0 flex-[1_1_190px]">
      {product.url ? (
        <a href={product.url} className={`${cls} transition-shadow hover:shadow-soft`}>
          {body}
        </a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

export function Products() {
  return (
    <section id="produk" className="scroll-mt-4 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-12 gap-y-10 px-6 py-20">
        <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-4 lg:max-w-[460px]">
          <span className="soft-label">Produk</span>
          <h2 className="soft-h2">
            <span className="whitespace-nowrap">Biar chat grup</span> nggak{" "}
            <span className="relative whitespace-nowrap">
              muter-muter.
              <Swoosh className="absolute -bottom-[0.14em] left-0 w-[95%]" />
            </span>
          </h2>
          <p className="max-w-[480px] text-[17px] leading-[1.6] text-muted">
            Tiga alat kecil buat urusan yang biasanya bikin grup ramai tapi nggak ada keputusannya. Caranya sama semua:
            buat, kirim link, beres.
          </p>
        </div>
        <ul className="flex min-w-0 flex-[1.5_1_600px] flex-wrap gap-4">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.key} product={p} />
          ))}
        </ul>
      </div>
    </section>
  );
}
