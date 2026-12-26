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
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
    shortcuts: [
      {
        name: "CV Builder",
        short_name: "CV Builder",
        description: "Build and export a professional CV",
        url: "/cv/builder",
        icons: [{ src: "/icon", sizes: "512x512" }],
      },
      {
        name: "OCR PDF",
        short_name: "OCR PDF",
        description: "Extract text from scanned PDFs and images",
        url: "/tools/ocr-pdf",
        icons: [{ src: "/icon", sizes: "512x512" }],
      },
      {
        name: "PDF to Word",
        short_name: "PDF to Word",
        description: "Convert a PDF into an editable Word document",
        url: "/tools/pdf-to-word",
        icons: [{ src: "/icon", sizes: "512x512" }],
      },
    ],
    screenshots: [],
    prefer_related_applications: false,
    related_applications: [],
  } satisfies MetadataRoute.Manifest;
}
