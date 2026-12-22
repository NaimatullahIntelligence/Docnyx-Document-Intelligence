import type { MetadataRoute } from "next";
import { TOOLS } from "@/lib/tools/catalog";

const BASE = "https://docnyx.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = ["", "/tools", "/chat", "/library", "/automations", "/pricing", "/privacy"].map((route) => ({
    url: `${BASE}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.7,
  }));

  const cvRoutes = [
    "/cv",
    "/cv/builder",
    "/cv/templates",
    "/cv/import",
    "/cv/intelligence",
    "/cv/job-match",
    "/cv/cover-letter",
    "/cv/outreach",
  ].map((route) => ({
    url: `${BASE}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const toolRoutes = TOOLS.map((tool) => ({
    url: `${BASE}/tools/${tool.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...cvRoutes, ...toolRoutes];
}
