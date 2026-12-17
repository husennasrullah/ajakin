import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { OldBrowserNotice } from "@bareng/ui";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-bricolage",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Titip — daftar titipan belanja bareng", template: "%s · Titip" },
  description: "Satu daftar buat semua titipan. Temen-temen nulis, yang belanja tinggal centang. Tanpa daftar akun.",
  applicationName: "Titip",
  openGraph: { title: "Titip — daftar titipan belanja bareng", description: "Satu daftar buat semua titipan. Temen-temen nulis, yang belanja tinggal centang. Tanpa daftar akun.", siteName: "Titip", type: "website", locale: "id_ID" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#eafbf3",
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${bricolage.variable} ${inter.variable} overflow-x-clip`}>
      <body className="min-h-dvh overflow-x-clip font-sans antialiased">
        <OldBrowserNotice />
        <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-5 pb-6">
          {children}
        </div>
        <Analytics />
      </body>
    </html>
  );
}
