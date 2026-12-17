/**
 * Public base URL. An unset NEXT_PUBLIC_SITE_URL must never leak localhost into
 * production metadata (it broke link previews once), so production falls back
 * to the app's real domain.
 */
export function siteUrl(devFallback: string, productionUrl: string): string {
  const fallback = process.env.NODE_ENV === "production" ? productionUrl : devFallback;
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
}
