import { siteUrl as sharedSiteUrl } from "@bareng/app-kit/site";

export function siteUrl(): string {
  return sharedSiteUrl("http://localhost:3005", "https://patungan.barengin.web.id");
}
