import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://docnyx.app"),
  title: {
    default: "DOCNYX — AI Document Intelligence Platform",
    template: "%s | DOCNYX",
  },
  description:
    "Convert, OCR, analyse and compare documents with DOCNYX. Free PDF tools, Arabic and English OCR, and AI answers with page-level citations.",
  keywords: [
    "document intelligence",
    "pdf tools",
    "ocr",
    "arabic ocr",
    "pdf to word",
    "pdf to excel",
    "document chat",
    "invoice extraction",
  ],
  openGraph: {
    title: "DOCNYX — AI Document Intelligence Platform",
    description:
      "Convert, OCR, analyse and compare documents. Free tools, page-cited AI answers, Arabic and English support.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col antialiased`}>
        <TooltipProvider>
          <Providers>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </Providers>
        </TooltipProvider>
        <Script src="https://cdn.jsdelivr.net/gh/IdeavoAI/ideavo-scripts@latest/scripts/ideavo.min.js" />
      </body>
    </html>
  );
}
