import { ImageResponse } from "next/og";

export const runtime = "nodejs";

const SIZE = { width: 1200, height: 630 };

function clean(value: string | null, fallback = ""): string {
  return (value ?? fallback).replace(/\s+/g, " ").trim().slice(0, 120);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = clean(searchParams.get("title"), "Document intelligence");
  const subtitle = clean(searchParams.get("subtitle"));
  const eyebrow = clean(searchParams.get("eyebrow"));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b1220 0%, #101c33 60%, #0b1220 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "58px",
              height: "58px",
              borderRadius: "16px",
              background: "#2f5fd0",
              fontSize: "30px",
              fontWeight: 700,
            }}
          >
            D
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              fontWeight: 600,
              letterSpacing: "4px",
              color: "#cbd5e1",
            }}
          >
            DOCNYX
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {eyebrow ? (
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                letterSpacing: "3px",
                textTransform: "uppercase",
                color: "#93c5fd",
              }}
            >
              {eyebrow}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              fontSize: title.length > 58 ? "58px" : "72px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-1px",
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div style={{ display: "flex", fontSize: "28px", lineHeight: 1.35, color: "#cbd5e1" }}>
              {subtitle}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#94a3b8",
          }}
        >
          <span>docnyx.app</span>
          <span>Free · Private · Arabic + English</span>
        </div>
      </div>
    ),
    {
      ...SIZE,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800",
      },
    },
  );
}
