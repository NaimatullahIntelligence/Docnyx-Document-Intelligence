import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DOCNYX — Documents Intelligence (Documents OS)",
    short_name: "DOCNYX",
    description: SITE.description,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: SITE.backgroundColor,
    theme_color: SITE.themeColor,
    lang: "en",
    dir: "ltr",
    categories: ["productivity", "utilities", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcuts: [
      {
        name: "CV Builder",
        short_name: "CV Builder",
        description: "Build and export a professional CV",
        url: "/cv/builder",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "OCR PDF",
        short_name: "OCR PDF",
        description: "Extract text from scanned PDFs and images",
        url: "/tools/ocr-pdf",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "PDF to Word",
        short_name: "PDF to Word",
        description: "Convert a PDF into an editable Word document",
        url: "/tools/pdf-to-word",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    screenshots: [],
    prefer_related_applications: false,
    related_applications: [],
  } satisfies MetadataRoute.Manifest;
}
