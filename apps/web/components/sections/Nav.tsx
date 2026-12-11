import { BRAND_NAME } from "@bareng/ui";
import { BrandMark, BrandName } from "@/components/BrandMark";

const links = [
  { href: "#produk", label: "Produk" },
  { href: "#cara", label: "Cara kerja" },
  { href: "#faq", label: "FAQ" },
];

export function Nav() {
  return (
    <header className="relative z-10 mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 py-5">
      <a href="#top" className="flex items-center gap-2.5" aria-label={`${BRAND_NAME}, ke atas`}>
        <BrandMark />
        <BrandName className="text-2xl tracking-[-0.6px]" />
      </a>
      <nav aria-label="Menu utama" className="flex flex-wrap items-center gap-1.5">
        {links.map((l) => (
          <a key={l.href} href={l.href} className="rounded-xl px-3 py-2.5 text-[15px] font-semibold hover:text-primary">
            {l.label}
          </a>
        ))}
        <a href="#produk" className="pop-btn ml-1.5 h-11 rounded-[14px] bg-white px-[18px] text-base shadow-pop-md">
          Mulai gratis
        </a>
      </nav>
    </header>
  );
}
