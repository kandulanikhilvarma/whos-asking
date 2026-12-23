import type { MetadataRoute } from "next";
import { ORDER } from "@/content/agents";
import { SITE } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/try", "/now", "/how", "/lineup", "/research", "/card", "/privacy", ...ORDER.map((id) => `/agents/${id}`)].map((path) => ({ url: SITE.url + path }));
}
