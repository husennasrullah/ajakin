/** Production falls back to the real domain so metadata never points at localhost. */
export function siteUrl(): string {
  const fallback = process.env.NODE_ENV === "production" ? "https://barengin.web.id" : "http://localhost:3003";
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
}
