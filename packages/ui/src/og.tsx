import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_NAME } from "./brand";

// Server-only (node:fs): import it as "@bareng/ui/og" from opengraph-image files,
// never from the client-safe "@bareng/ui" barrel.

const INK = "#1B1736";
/** Family name for ImageResponse styles; falls back to Satori's default if the files can't be read. */
export const OG_FONT = "Bricolage Grotesque";
const MUTED = "#4A4566";

export interface ProductOgTheme {
  ground: string;
  primary: string;
  onPrimary: string;
  accent: string;
}

export interface ProductOgCardProps {
  name: string;
  /** Big line: the room title, or the product's promise on its home page. */
  headline: string;
  /** Small line above the headline, e.g. "Kamu diajak ikut". */
  kicker?: string;
  cta: string;
  theme: ProductOgTheme;
  /** PNG data URL of the product mascot; omitted = no art. */
  mascot?: string;
}

/**
 * 1200×630 link-preview card for `next/og` ImageResponse (Satori: inline
 * styles only, every element with children needs display:flex).
 */
export function ProductOgCard({ name, headline, kicker, cta, theme, mascot }: ProductOgCardProps) {
  const long = headline.length > 34;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: theme.ground, padding: 56, position: "relative", fontFamily: OG_FONT }}>
      <div style={{ position: "absolute", top: -150, right: -110, width: 480, height: 480, borderRadius: 9999, background: theme.accent, display: "flex" }} />
      {mascot && (
        // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>
        <img src={mascot} width={400} height={400} alt="" style={{ position: "absolute", right: 30, bottom: 20 }} />
      )}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: theme.primary, border: `6px solid ${INK}`, boxShadow: `6px 6px 0 ${INK}`, display: "flex" }} />
          <span style={{ fontSize: 44, fontWeight: 800, color: INK }}>{name}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: mascot ? 700 : 1000 }}>
          {kicker && <span style={{ fontSize: 32, fontWeight: 700, color: MUTED }}>{kicker}</span>}
          <span style={{ fontSize: long ? 64 : 84, fontWeight: 800, lineHeight: 1.02, color: INK, letterSpacing: -3 }}>{headline}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ display: "flex", background: theme.primary, color: theme.onPrimary, border: `6px solid ${INK}`, boxShadow: `8px 8px 0 ${INK}`, borderRadius: 28, padding: "16px 32px", fontSize: 36, fontWeight: 800 }}>
            {cta}
          </div>
          <span style={{ fontSize: 26, fontWeight: 700, color: MUTED }}>{`bagian dari ${BRAND_NAME}`}</span>
        </div>
      </div>
    </div>
  );
}

export const OG_SIZE = { width: 1200, height: 630 };

/** Reads the app's `public/mascot.png`; a missing file just drops the art. */
async function mascotDataUrl(): Promise<string | undefined> {
  try {
    const png = await readFile(join(process.cwd(), "public", "mascot.png"));
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return undefined;
  }
}

type OgFont = { name: string; data: ArrayBuffer; weight: 600 | 800; style: "normal" };

async function loadFont(url: URL, weight: 600 | 800): Promise<OgFont | null> {
  try {
    const buf = await readFile(url);
    return { name: OG_FONT, data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, weight, style: "normal" };
  } catch (err) {
    console.error("OG font missing, using default font", err);
    return null;
  }
}

/**
 * Bricolage Grotesque (static TTF: Satori can't read woff2 or variable fonts).
 * `new URL(..., import.meta.url)` lets the bundler ship the files with each app.
 */
export async function ogFonts(): Promise<OgFont[]> {
  const fonts = await Promise.all([
    loadFont(new URL("../fonts/BricolageGrotesque-SemiBold.ttf", import.meta.url), 600),
    loadFont(new URL("../fonts/BricolageGrotesque-ExtraBold.ttf", import.meta.url), 800),
  ]);
  return fonts.filter((f): f is OgFont => f !== null);
}

export async function productOgImage(props: Omit<ProductOgCardProps, "mascot">): Promise<ImageResponse> {
  const [mascot, fonts] = await Promise.all([mascotDataUrl(), ogFonts()]);
  return new ImageResponse(<ProductOgCard {...props} mascot={mascot} />, { ...OG_SIZE, fonts });
}
