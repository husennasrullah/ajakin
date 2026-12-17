import { siteUrl as sharedSiteUrl } from "@bareng/app-kit/site";

export function siteUrl(): string {
  return sharedSiteUrl("http://localhost:3001", "https://sepakat.barengin.web.id");
}
