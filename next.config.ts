import type { NextConfig } from "next";

/**
 * Ideavo preview runs the app in a cross-origin iframe and needs relaxed
 * framing + dev origins + the Ideavo tagger. That is opt-in only:
 * set DOCNYX_PREVIEW=1 in the preview environment. Every other
 * environment (including production) gets strict frame protection.
 */
const isPreview = process.env.DOCNYX_PREVIEW === "1";

const nextConfig: NextConfig = {
  // React Compiler roughly doubles dev compile memory; on the small sandbox
  // that made `next dev` exceed available RAM and get killed. Keep it on for
  // production builds only.
  reactCompiler: process.env.NODE_ENV === "production",
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), midi=(), magnetometer=(), gyroscope=(), accelerometer=(), display-capture=(), clipboard-write=(self)",
          },
          // No preload: that is near-irreversible and an owner decision.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          ...(isPreview
            ? []
            : [{ key: "X-Frame-Options", value: "SAMEORIGIN" }]),
          {
            // Enforced after a local production check of the key pages.
            // frame-ancestors is 'self' everywhere except the opt-in
            // Ideavo preview (DOCNYX_PREVIEW=1), whose iframe is
            // cross-origin.
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https://cdn.jsdelivr.net; connect-src 'self' https:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; frame-ancestors ${isPreview ? "*" : "'self'"}; base-uri 'self'; form-action 'self'`,
          },
        ],
      },
      {
        // The service worker must always revalidate so PWA updates land.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, immutable" }],
      },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // Reclaim Turbopack's in-memory cache after it is snapshotted to disk so
    // long dev sessions do not exhaust the sandbox's small RAM budget.
    turbopackMemoryEviction: "full",
  },
  cacheComponents:false,
  // Emit a self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  serverExternalPackages: [
    "@napi-rs/canvas",
    "pdfjs-dist",
    "tesseract.js",
    "mammoth",
    "xlsx",
    "docx",
    "pptxgenjs",
  ],
  outputFileTracingIncludes: {
    "/api/ocr": ["./src/assets/fonts/**/*"],
    // Native/worker assets loaded at runtime by the OCR and PDF paths.
    "/*": [
      "./node_modules/@napi-rs/canvas/**/*",
      "./node_modules/tesseract.js/**/*",
      "./node_modules/tesseract.js-core/**/*",
      "./node_modules/pdfjs-dist/standard_fonts/**/*",
    ],
  },
  images: {
    unoptimized: process.env.NODE_ENV === 'development',
    // No remote images are loaded through next/image today, so the
    // allowlist is empty. Add exact hostnames here if that changes;
    // never a wildcard (SSRF / image-optimizer abuse surface).
    remotePatterns: [],
  },
  // Preview only (DOCNYX_PREVIEW=1): the Ideavo preview runs inside a
  // cross-origin iframe on a public host, so every dev origin must be
  // allowed there. Next rejects a bare "*" here, so "**.*" is the widest
  // pattern its matcher accepts (localhost is always allowed). Outside
  // preview, no extra dev origins and no Ideavo tagger.
  ...(isPreview ? { allowedDevOrigins: ['**.*'] } : {}),
  ...(isPreview
    ? {
        turbopack: {
          rules: {
            "*.{jsx,tsx}": {
              condition: { not: 'foreign' },
              loaders: [require.resolve('@ideavo/webpack-tagger')],
            },
          },
        },
      }
    : {}),
} as NextConfig;

export default nextConfig;
