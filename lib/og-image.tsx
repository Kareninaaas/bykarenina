import { ImageResponse } from "next/og";

export const OG_SIZE = {
  width: 1200,
  height: 630,
};

export function createPortfolioOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0077f5",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(255, 255, 255, 0.14) 0%, transparent 55%)",
          color: "#ffffff",
          padding: "64px 72px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Signature orange cover band accent */}
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            width: 36,
            display: "flex",
            background: "linear-gradient(180deg, #ff964f 0%, #f56c1b 55%, #c2480b 100%)",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingRight: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "rgba(255, 255, 255, 0.85)",
            }}
          >
            <span>(Portfolio)</span>
            <span>(Product Designer)</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 52,
              height: 52,
              borderRadius: 12,
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              border: "2px solid rgba(255, 255, 255, 0.35)",
              fontSize: 28,
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            K
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: 920,
            paddingRight: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 92,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.02,
            }}
          >
            Karenina
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 34,
              fontWeight: 400,
              lineHeight: 1.35,
              color: "rgba(255, 255, 255, 0.9)",
            }}
          >
            Indonesian product designer with 5+ years of experience in gamification, behavior design, and product strategy.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.25)",
            paddingTop: 24,
            paddingRight: 28,
            fontSize: 22,
            color: "rgba(255, 255, 255, 0.8)",
          }}
        >
          <span>Jakarta-based · Strategic &amp; Behavior Design</span>
          <span>kareninaaas@gmail.com</span>
        </div>
      </div>
    ),
    OG_SIZE
  );
}

export function createBrandIconImage(size: number) {
  const fontSize = Math.round(size * 0.56);
  const borderRadius = Math.round(size * 0.22);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0077f5",
          borderRadius,
          color: "#ffffff",
          fontFamily: "sans-serif",
          fontSize,
          fontWeight: 700,
          letterSpacing: "-0.04em",
          position: "relative",
        }}
      >
        <span>K</span>
        <div
          style={{
            position: "absolute",
            right: Math.max(3, Math.round(size * 0.14)),
            bottom: Math.max(3, Math.round(size * 0.16)),
            width: Math.max(4, Math.round(size * 0.14)),
            height: Math.max(4, Math.round(size * 0.14)),
            borderRadius: 999,
            backgroundColor: "#ff7d2c",
            display: "flex",
          }}
        />
      </div>
    ),
    { width: size, height: size }
  );
}
