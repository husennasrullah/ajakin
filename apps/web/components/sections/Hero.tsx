import Image from "next/image";
import {
  ArrowRight,
  BoltIcon,
  CalendarIcon,
  CartIcon,
  ChatIcon,
  Check,
  ClockIcon,
  PlayIcon,
  ShieldIcon,
  UsersIcon,
  UtensilsIcon,
} from "@bareng/ui";
import { MAIN_PRODUCT } from "@/lib/products";
import { Swoosh } from "@/components/Swoosh";
import people from "@/public/hero-people.webp";

const perks = [
  { icon: <BoltIcon size={16} />, tint: "bg-lemon-tint text-lemon-text", label: "Bagikan via WA" },
  { icon: <UsersIcon size={16} />, tint: "bg-lilac-tint text-primary", label: "Isi bersama" },
  { icon: <ShieldIcon size={16} />, tint: "bg-mint-tint text-mint-text", label: "Link admin terpisah" },
];

// Everything in the collage is sized in container units (cqw) so it scales as one picture.
const card = "absolute flex flex-col rounded-[3cqw] bg-white p-[2.8cqw] shadow-soft-lg";
const chip = "flex items-center gap-[1cqw] self-start rounded-[1.6cqw] px-[1.6cqw] py-[0.8cqw] text-[2.4cqw] font-bold";
const icon = "size-[2.8cqw] shrink-0";

/** Product mini cards around the illustration. Decorative: the products section below says the same in text. */
function Collage() {
  return (
    <div aria-hidden="true" className="@container relative aspect-[840/700] w-full min-w-0 select-none">
      {/* Soft lilac blob behind everything. */}
      <svg viewBox="0 0 840 700" className="absolute inset-0 size-full" preserveAspectRatio="none">
        <path
          d="M150 130C230 40 380 20 520 40s270 70 300 210-10 290-90 370-280 80-430 60S30 620 10 480 70 220 150 130z"
          className="fill-lilac-blob/60"
        />
      </svg>

      <Image
        src={people}
        alt=""
        priority
        sizes="(min-width: 1024px) 560px, 90vw"
        className="absolute right-[-4%] bottom-[-2%] h-auto w-[86%]"
      />

      {/* Kapan Nih? */}
      <div className={`${card} top-[5%] left-[3%] w-[40%] -rotate-[4deg] gap-[1.4cqw]`}>
        <span className={`${chip} bg-lilac-tint text-primary`}>
          <CalendarIcon className={icon} /> Kapan Nih?
        </span>
        <span className="font-display text-[5cqw] leading-none font-extrabold tracking-[-0.15cqw]">Sabtu, 16 Jan</span>
        <span className="flex items-center gap-[1cqw] text-[2.4cqw] font-semibold">
          <ClockIcon className={`${icon} text-faint`} /> Pukul 19.00
        </span>
        <span className="flex items-center gap-[1cqw] text-[2.4cqw] font-semibold">
          <UsersIcon className={`${icon} text-primary`} /> 7 dari 9 orang bisa
        </span>
      </div>

      {/* Sepakat */}
      <div className={`${card} top-[13%] left-[50%] w-[39%] rotate-[5deg] gap-[1.3cqw]`}>
        <span className={`${chip} bg-peach-tint text-coral-deep`}>
          <UtensilsIcon className={icon} /> Sepakat
        </span>
        <span className="font-display text-[3.8cqw] font-extrabold">Makan di mana?</span>
        {[
          ["Bakso Pak Kumis", 5, "w-[78%]"],
          ["Sate Taichan", 2, "w-[32%]"],
        ].map(([label, n, w]) => (
          <span key={label} className="flex flex-col gap-[0.6cqw] text-[2.3cqw] font-semibold">
            <span className="flex justify-between">
              <span>{label}</span>
              <span>{n}</span>
            </span>
            <span className="h-[1cqw] overflow-hidden rounded-full bg-peach-tint">
              <span className={`block h-full rounded-full bg-coral ${w}`} />
            </span>
          </span>
        ))}
      </div>

      {/* Titip */}
      <div className={`${card} top-[37%] left-[0%] w-[37%] -rotate-[3deg] gap-[1.2cqw]`}>
        <span className={`${chip} bg-mint-tint text-mint-text`}>
          <CartIcon className={icon} /> Titip
        </span>
        <span className="flex items-center gap-[1.2cqw] text-[2.3cqw] font-semibold">
          <span className="flex size-[3.2cqw] shrink-0 items-center justify-center rounded-[0.8cqw] bg-mint-deep text-white">
            <Check className="size-[2.2cqw]" strokeWidth={3.5} />
          </span>
          <span className="flex-1 whitespace-nowrap">Indomie goreng ×5</span>
          <span className="text-[2cqw] text-faint">Sari</span>
        </span>
        <span className="h-px bg-line" />
        <span className="flex items-center gap-[1.2cqw] text-[2.3cqw] font-semibold">
          <span className="size-[3.2cqw] shrink-0 rounded-[0.8cqw] border-[0.3cqw] border-line bg-white" />
          <span className="flex-1">Susu UHT 1 L</span>
          <span className="text-[2cqw] text-faint">Dimas</span>
        </span>
      </div>

      {/* "Sent to the group chat": dashed path into a chat bubble. */}
      <svg viewBox="0 0 160 60" className="absolute top-[4%] left-[61%] w-[13%] text-ink/60" fill="none">
        <path d="M2 55C30 20 70 10 95 30c10 8 2 20-6 12-10-10 20-38 66-34" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 7" strokeLinecap="round" />
      </svg>
      <span className="absolute top-[1%] left-[76%] flex size-[9.5cqw] items-center justify-center rounded-full bg-chat text-white shadow-soft">
        <ChatIcon className="size-[5cqw]" strokeWidth={2.4} />
      </span>
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative">
      {/* Background washes: lilac haze top right, cream glow bottom left. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 right-[-10%] size-[640px] rounded-full bg-lilac-tint blur-3xl" />
        <div className="absolute bottom-0 -left-40 size-[420px] rounded-full bg-cream blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-5 gap-y-4 px-5 pt-8 pb-4 lg:flex-nowrap lg:gap-x-2 lg:pb-5">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-4 lg:gap-5">
          <span className="flex items-center gap-2 self-start rounded-full bg-lemon-tint px-4 py-2 text-xs font-semibold">
            <BoltIcon size={16} />
            Langsung pakai di browser
          </span>
          <h1 className="font-display text-[clamp(32px,4.3vw,52px)] min-[360px]:text-[clamp(36px,4.3vw,52px)] leading-[1] font-extrabold tracking-[-0.045em]">
            <span className="whitespace-nowrap">Urusan bareng,</span>
            <br />
            <span className="relative text-primary">
              tanpa ribet.
              <Swoosh className="absolute -bottom-[0.16em] left-[0.05em] w-[2.9em]" />
            </span>
          </h1>
          <p className="max-w-[440px] text-sm leading-[1.55] text-muted">
            Dari atur jadwal sampai urusan patungan, semua bisa lewat satu link. Bagikan ke grup WhatsApp supaya
            teman-teman bisa ikut mengisi.
          </p>
          <div className="flex flex-wrap gap-3 sm:gap-3.5">
            <a href={MAIN_PRODUCT.url ?? "#produk"} className="soft-btn-primary h-12 w-full px-6 text-sm sm:w-auto sm:px-7">
              Buat jadwal kumpul
              <ArrowRight size={20} strokeWidth={2.6} />
            </a>
            <a href="#cara" className="soft-btn-outline h-12 w-full px-6 text-sm sm:w-auto">
              <PlayIcon size={22} strokeWidth={2.2} />
              Lihat cara kerja
            </a>
          </div>
          <ul className="mt-1 grid grid-cols-3 gap-2 sm:mt-2 sm:flex sm:flex-wrap sm:gap-x-7 sm:gap-y-3">
            {perks.map((p) => (
              <li key={p.label} className="flex flex-col items-center gap-1 text-center text-xs font-medium sm:flex-row sm:gap-2.5 sm:text-left sm:text-sm">
                <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 ${p.tint}`}>
                  {p.icon}
                </span>
                {p.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-[90%] min-w-0 flex-[1_1_420px] lg:-my-7 lg:w-full lg:max-w-[500px]">
          <Collage />
        </div>
      </div>

      {/* Cream wave that closes the hero. */}
      <svg aria-hidden="true" viewBox="0 0 1440 80" preserveAspectRatio="none" className="relative block h-12 w-full text-cream md:h-16">
        <path d="M0 40C240 80 480 0 720 30s480 50 720 10v40H0z" fill="currentColor" />
      </svg>
    </section>
  );
}
