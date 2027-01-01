import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/site-config";

const SITE_HOST = new URL(SITE_URL).hostname.replace(/^www\./, "");

export const alt = "BuildCrew - znajdź ludzi do projektu i budujcie razem";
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
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0f3d2e",
          color: "#ffffff",
          padding: "64px 72px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "28px", fontWeight: 700 }}>
          <div style={{ width: "7px", height: "32px", background: "#c0f55d" }} />
          Buildcreww
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: "930px" }}>
          <div style={{ fontSize: "70px", lineHeight: 1.02, letterSpacing: "-3px", fontWeight: 700 }}>
            Znajdź ludzi. Budujcie razem.
          </div>
          <div style={{ marginTop: "26px", fontSize: "26px", lineHeight: 1.4, color: "#c3d8cb" }}>
            Projekty i ludzie otwarci na wspólne budowanie.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #3b7b64", paddingTop: "22px", fontSize: "20px", color: "#a5c2b2" }}>
          <span>Development · Design · Product</span>
          <span>{SITE_HOST}</span>
        </div>
      </div>
    ),
    size,
  );
}
