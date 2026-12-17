import { ArrowDown, BRAND_NAME } from "@bareng/ui";
import { BrandMark, BrandName } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

const links = [
  { href: "#produk", label: "Produk" },
  { href: "#cara", label: "Cara kerja" },
  { href: "#faq", label: "FAQ" },
];

export function Nav() {
  return (
    <header className="relative z-20 mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-5 py-3">
      <a href="#top" className="flex items-center gap-2.5" aria-label={`${BRAND_NAME}, ke atas`}>
        <BrandMark />
        <BrandName className="text-[20px] tracking-[-0.6px] max-[354px]:sr-only sm:text-[24px]" />
      </a>
      <nav aria-label="Menu utama" className="flex items-center gap-1 max-md:hidden">
        {links.map((l) => (
          <a key={l.href} href={l.href} className="rounded-xl px-4 py-2.5 text-sm font-semibold hover:text-primary">
            {l.label}
          </a>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <a href="#produk" className="soft-btn-primary h-11 shrink-0 px-3 text-[13px] whitespace-nowrap min-[400px]:px-4 min-[400px]:text-sm sm:px-5 sm:text-[15px]">
          Pilih aplikasi
          <ArrowDown size={18} strokeWidth={2.6} className="max-[400px]:hidden" />
        </a>
      </div>
    </header>
  );
}
