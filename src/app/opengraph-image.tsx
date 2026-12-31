import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Promptfolio — Full-Stack Engineering & AI Systems";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#f6f2ea",
          color: "#1c1917",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              background: "#1c1917",
              color: "#f6f2ea",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
              fontFamily: "monospace",
            }}
          >
            P_
          </div>
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Promptfolio
          </span>
          <span
            style={{
              marginLeft: "auto",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid #d6cbb8",
              background: "#fbf9f5",
              fontSize: 18,
              color: "#57534e",
              fontFamily: "monospace",
            }}
          >
            available_for_projects = true
          </span>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#1c1917",
            }}
          >
            Full-Stack Engineering &amp; AI Systems
          </div>
          <div
            style={{
              fontSize: 26,
              color: "#57534e",
              maxWidth: 880,
              lineHeight: 1.45,
            }}
          >
            Web Applications · LINE OA &amp; LLM Automation · Clean Architecture
          </div>
        </div>

        {/* Bottom footer bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #dfd6c5",
            paddingTop: 24,
            fontSize: 20,
            color: "#78716c",
            fontFamily: "monospace",
          }}
        >
          <span>Next.js · TypeScript · PostgreSQL · Prisma · Supabase</span>
          <span style={{ color: "#92400e", fontWeight: 600 }}>by Phonlatat (H2o)</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
