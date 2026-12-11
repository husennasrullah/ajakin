import { BagIcon, BarsIcon, CalendarIcon } from "@bareng/ui";
import { PRODUCTS, type Product, type ProductKey } from "@/lib/products";

const HEAD: Record<ProductKey, { bg: string; icon: React.ReactNode }> = {
  kapan: { bg: "bg-primary", icon: <CalendarIcon size={26} strokeWidth={2.4} /> },
  sepakat: { bg: "bg-coral", icon: <BarsIcon size={26} strokeWidth={2.4} /> },
  titip: { bg: "bg-mint", icon: <BagIcon size={26} strokeWidth={2.4} /> },
};

function ProductCard({ product }: { product: Product }) {
  const live = product.url !== null;
  const head = HEAD[product.key];
  return (
    <li className="flex min-w-0 flex-[1_1_300px] flex-col overflow-hidden rounded-[26px] border-[2.5px] border-ink bg-white shadow-pop-lg">
      <div className={`flex min-h-[92px] items-center justify-between border-b-[2.5px] border-ink px-6 py-[18px] ${head.bg}`}>
        <span
          aria-hidden="true"
          className="flex size-[52px] items-center justify-center rounded-2xl border-[2.5px] border-ink bg-white"
        >
          {head.icon}
        </span>
        <span
          className={`rounded-full border-2 border-ink px-[11px] py-[5px] text-xs font-extrabold tracking-[0.6px] uppercase ${
            live ? "bg-lemon" : "bg-white"
          }`}
        >
          {live ? "Sudah bisa dipakai" : "Segera hadir"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 px-6 pt-[22px] pb-6">
        <h3 className="font-display text-[30px] font-extrabold tracking-[-0.8px]">{product.name}</h3>
        <p className="text-base leading-normal text-muted">{product.desc}</p>
        <ul className="mt-0.5 flex flex-wrap gap-2" aria-label="Cocok buat">
          {product.uses.map((u) => (
            <li key={u} className="rounded-full border-2 border-ink bg-ground px-[11px] py-[5px] text-[13px] font-semibold">
              {u}
            </li>
          ))}
        </ul>
        {live && (
          <a href={product.url!} className="pop-btn mt-auto h-[50px] rounded-2xl bg-primary text-[17px] text-on-primary shadow-pop-md">
            Coba sekarang
          </a>
        )}
      </div>
    </li>
  );
}

export function Products() {
  return (
    <section id="produk" className="scroll-mt-4 border-y-[2.5px] border-ink bg-white">
      <div className="mx-auto flex max-w-[1160px] flex-col gap-10 px-6 py-20">
        <div className="flex max-w-[640px] flex-col gap-2.5">
          <span className="text-[13px] font-bold tracking-[0.8px] text-muted uppercase">Produk</span>
          <h2 className="font-display text-[clamp(34px,4.4vw,52px)] leading-[1.02] font-extrabold tracking-[-1.5px]">
            Biar chat grup nggak muter-muter.
          </h2>
          <p className="text-[17px] leading-[1.55] text-muted">
            Tiga alat kecil buat urusan yang biasanya bikin grup ramai tapi nggak ada keputusannya. Caranya sama semua:
            buat, kirim link, beres.
          </p>
        </div>
        <ul className="flex flex-wrap gap-6">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.key} product={p} />
          ))}
        </ul>
      </div>
    </section>
  );
}
