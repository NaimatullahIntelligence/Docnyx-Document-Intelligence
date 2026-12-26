import { ImageResponse } from "next/og";
import { TwinPageMark } from "@/lib/brand-image";

export const alt = "DOCNYX — Documents Intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          backgroundColor: "#0E1B2C",
          paddingLeft: 110,
        }}
      >
        <TwinPageMark size={300} />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 60 }}>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 700, letterSpacing: -2 }}>
            <span style={{ color: "#FAF7F0" }}>DOC</span>
            <span style={{ color: "#C6A15B" }}>NYX</span>
          </div>
          <div style={{ fontSize: 42, color: "#FAF7F0", marginTop: 10 }}>
            Documents Intelligence
          </div>
          <div style={{ width: 180, height: 6, backgroundColor: "#C6A15B", marginTop: 28 }} />
        </div>
      </div>
    ),
    { ...size },
  );
}
