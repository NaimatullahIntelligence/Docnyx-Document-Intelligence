/**
 * Twin Page artwork for generated icon/OG images (ImageResponse).
 * King's final logo choice 2026-12-26: ink #0E1B2C, gold #C6A15B,
 * cream #FAF7F0. Kept as code so no binary assets are needed.
 */
export function TwinPageMark({ size }: { size: number }) {
  const pageW = size * 0.27;
  const pageH = size * 0.56;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0E1B2C",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <div
          style={{
            width: pageW,
            height: pageH,
            backgroundColor: "#FAF7F0",
            borderTopLeftRadius: size * 0.03,
            borderBottomLeftRadius: size * 0.03,
            transform: "skewY(4deg)",
          }}
        />
        <div
          style={{
            width: Math.max(3, size * 0.035),
            height: pageH * 1.06,
            backgroundColor: "#C6A15B",
            borderRadius: size * 0.02,
            marginLeft: -size * 0.008,
            marginRight: -size * 0.008,
          }}
        />
        <div
          style={{
            width: pageW,
            height: pageH,
            backgroundColor: "#E8E2D6",
            borderTopRightRadius: size * 0.03,
            borderBottomRightRadius: size * 0.03,
            transform: "skewY(-4deg)",
          }}
        />
      </div>
    </div>
  );
}
