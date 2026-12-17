import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { BRAND_NAME, OldBrowserNotice } from "@bareng/ui";
import { siteUrl } from "@/lib/site";
import { THEME_KEY } from "@/lib/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-bricolage",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const description =
  `Buat jadwal kumpul, voting, atau daftar titipan di ${BRAND_NAME}. Bagikan link ke grup WhatsApp dan kumpulkan jawaban teman-teman di satu halaman.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${BRAND_NAME} — urusan bareng, tanpa ribet`, template: `%s · ${BRAND_NAME}` },
  description,
  applicationName: BRAND_NAME,
  openGraph: { title: `${BRAND_NAME} — urusan bareng, tanpa ribet`, description, type: "website", locale: "id_ID" },
};

export const viewport: Viewport = {
  themeColor: "#fdfcff",
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning className={`${bricolage.variable} ${inter.variable} scroll-smooth`}>
      <head>
        {/* Runs before first paint so a saved dark choice doesn't flash light. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-dvh overflow-x-clip font-sans antialiased"><OldBrowserNotice />{children}<Analytics /></body>
    </html>
  );
}
