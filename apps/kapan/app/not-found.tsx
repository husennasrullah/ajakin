import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col gap-6">
      <Logo />
      <div className="pop-card flex flex-col gap-3 p-6">
        <h1 className="font-display text-3xl font-extrabold tracking-[-1px]">Yah, acaranya nggak ketemu</h1>
        <p className="text-sm text-muted">Mungkin link-nya salah ketik, atau acaranya sudah kedaluwarsa.</p>
      </div>
      <Link href="/" className="pop-btn h-14 bg-violet text-lg text-white">
        Bikin acara baru
      </Link>
    </main>
  );
}
