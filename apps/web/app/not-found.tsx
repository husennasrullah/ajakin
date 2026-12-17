import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BRAND_NAME } from "@bareng/ui";
import { BrandMark, BrandName } from "@/components/BrandMark";

export const metadata: Metadata = { title: "Halaman nggak ketemu" };

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <header className="mx-auto flex w-full max-w-[1120px] items-center px-5 py-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${BRAND_NAME}, ke beranda`}>
          <BrandMark />
          <BrandName className="text-[20px] tracking-[-0.6px] sm:text-[24px]" />
        </Link>
      </header>
      <main id="konten" className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center px-5 pb-16">
        <div className="soft-card flex flex-col gap-4 p-7 max-sm:p-5">
          <span className="soft-label">Error 404</span>
          <h1 className="font-display text-[32px] leading-[1.05] font-extrabold tracking-[-1px] sm:text-[40px]">
            Yah, halamannya nggak ketemu.
          </h1>
          <p className="text-[15px] leading-[1.45] text-muted">
            Mungkin link-nya salah ketik atau sudah dipindah. Kalau kamu cari jadwal, voting, atau titipan dari grup, minta link-nya lagi ke yang bikin.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/" className="soft-btn-primary h-12 px-6 text-sm max-sm:w-full">
              Ke beranda
              <ArrowRight size={20} strokeWidth={2.6} />
            </Link>
            <Link href="/#produk" className="soft-btn-outline h-12 px-6 text-sm max-sm:w-full">
              Lihat aplikasi
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
