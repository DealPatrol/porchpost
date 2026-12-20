import { ImageResponse } from "next/og";
import { PRICE_PER_PLATFORM } from "./consent";

export const ogSize = { width: 1200, height: 630 };

/** Shared 1200×630 social card in the site's orange and stone style. */
export function ogImage({
  kicker,
  title,
  accent,
}: {
  kicker: string;
  title: string;
  accent: string;
}) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#fffcf5",
        color: "#142337",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: "#cb420e",
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 40,
            fontWeight: 800,
          }}
        >
          P
        </div>
        <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1.5 }}>
          PorchPost
        </div>
        <div
          style={{
            marginLeft: "auto",
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#c2410c",
          }}
        >
          {kicker}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
            color: "#c2410c",
          }}
        >
          {accent}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            display: "flex",
            background: "#ffdfbe",
            borderRadius: 999,
            padding: "14px 28px",
            fontSize: 28,
            fontWeight: 800,
          }}
        >
          Text a photo → reply Y → posted
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, marginLeft: "auto" }}>
          {`$${PRICE_PER_PLATFORM}/month per platform`}
        </div>
      </div>
    </div>,
    ogSize,
  );
}
