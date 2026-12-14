import Link from "next/link";
import { Logo } from "@/components/Logo";
export default function NotFound() { return <main className="flex flex-1 flex-col gap-6"><Logo /><div className="pop-card p-6"><h1 className="font-display text-3xl font-extrabold">Daftarnya nggak ketemu</h1><p className="mt-2 text-sm text-muted">Cek lagi link-nya, atau buat daftar baru.</p></div><Link href="/" className="pop-btn h-14 bg-primary text-lg text-on-primary">Buat daftar baru</Link></main>; }
