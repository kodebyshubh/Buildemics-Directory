import { ImageResponse } from "next/og";
import { getPublicProfileBySlug } from "@/lib/profile/queries";
import { isValidSlug } from "@/lib/profile/slug";

export const alt = "Buildemics student profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = isValidSlug(slug) ? await getPublicProfileBySlug(slug) : null;
  const name = p?.displayName ?? "Buildemics Student Directory";
  const headline = p?.headline ?? "Research and projects by school students";
  const skills = p?.skills.slice(0, 4) ?? [];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg, #2F1AA3 0%, #5C1FD0 55%, #BA8CEE 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700 }}>
          <div style={{ display: "flex", width: 56, height: 56, borderRadius: 16, background: "white", color: "#5C1FD0", alignItems: "center", justifyContent: "center" }}>B</div>
          Buildemics Student Directory
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {p?.isFeatured ? <div style={{ display: "flex", fontSize: 28, fontWeight: 600, color: "#F4F2FF" }}>★ Buildemics Researcher</div> : null}
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>{name}</div>
          <div style={{ display: "flex", fontSize: 34, opacity: 0.9, maxWidth: 1000 }}>{headline.slice(0, 110)}</div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {skills.map((s) => (
            <div key={s} style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.16)", fontSize: 26 }}>{s}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
