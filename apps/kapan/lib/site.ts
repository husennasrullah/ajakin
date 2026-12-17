import { siteUrl as sharedSiteUrl } from "@bareng/app-kit/site";

export function siteUrl(): string {
  return sharedSiteUrl("http://localhost:3000", "https://kapan-nih.barengin.web.id");
}
