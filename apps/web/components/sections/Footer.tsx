import { BrandName } from "@/components/BrandMark";
import { PRODUCTS } from "@/lib/products";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-muted">
        <div className="flex flex-col gap-1">
          <BrandName className="text-xl text-ink" />
          <p>Atur jadwal, peserta, voting, titipan, acakan, dan patungan lewat link.</p>
        </div>
        <nav aria-label="Produk" className="flex flex-wrap gap-x-[18px]">
          {PRODUCTS.map((p) => (
            <a key={p.key} href={p.url ?? "#produk"} className="inline-flex h-11 items-center font-semibold hover:text-primary">
              {p.name}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
