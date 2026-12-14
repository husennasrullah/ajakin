import { ArrowDown, BRAND_NAME } from "@bareng/ui";
import { BrandMark, BrandName } from "@/components/BrandMark";

const links = [
  { href: "#produk", label: "Produk" },
  { href: "#cara", label: "Cara kerja" },
  { href: "#faq", label: "FAQ" },
];

export function Nav() {
  return (
    <header className="relative z-20 mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-4 xl:px-10">
      <a href="#top" className="flex items-center gap-2.5" aria-label={`${BRAND_NAME}, ke atas`}>
        <BrandMark />
        <BrandName className="text-[22px] tracking-[-0.6px] sm:text-[26px]" />
      </a>
      <nav aria-label="Menu utama" className="flex items-center gap-1 max-md:hidden">
        {links.map((l) => (
          <a key={l.href} href={l.href} className="rounded-xl px-4 py-2.5 text-base font-semibold hover:text-primary">
            {l.label}
          </a>
        ))}
      </nav>
      <a href="#produk" className="soft-btn-primary h-11 shrink-0 px-4 text-sm whitespace-nowrap sm:px-5 sm:text-[15px]">
        Pilih aplikasi
        <ArrowDown size={18} strokeWidth={2.6} className="max-[360px]:hidden" />
      </a>
    </header>
  );
}
