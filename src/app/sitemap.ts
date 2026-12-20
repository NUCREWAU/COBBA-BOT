import type { MetadataRoute } from "next";
import { comingSoonEnabled } from "@/lib/coming-soon";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = comingSoonEnabled()
    ? ["", "/privacy", "/terms"]
    : ["", "/waitlist", "/book-demo", "/sign-in", "/pricing", "/about", "/contact", "/privacy", "/terms"];
  return pages.map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
