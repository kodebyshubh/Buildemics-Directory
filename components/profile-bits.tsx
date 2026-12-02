import Link from "next/link";
import type { PublicProfile } from "@/lib/profile/types";

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

/** Initials only: no photo uploads, to protect minors. */
export function Avatar({ name, size = "md", isFeatured = false }: { name: string; size?: "md" | "lg"; isFeatured?: boolean }) {
  const dim = size === "lg" ? "h-20 w-20 text-2xl" : "h-12 w-12 text-base";
  const tone = isFeatured ? "bg-gradient-to-br from-lilac to-deep text-white" : "bg-lavender text-deep";
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-2xl font-semibold ${dim} ${tone}`}>
      {initials(name)}
    </span>
  );
}

export function ResearcherBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-lilac to-deep px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
      <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current">
        <path d="M8 1l2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.4 3.9 13.6l.9-4.6L1.4 5.8 6 5.2z" />
      </svg>
      {compact ? "Researcher" : "Buildemics Researcher"}
    </span>
  );
}

function metaLine(p: PublicProfile): string {
  return [p.grade ? `Grade ${p.grade}` : null, p.school, p.city].filter(Boolean).join(" · ");
}

type CardProps = { profile: PublicProfile; reasons?: string[] };

/** Directory card. Researchers get a gradient frame and their research title up front. */
export function ProfileCard({ profile: p, reasons }: CardProps) {
  const research = p.projects.find((x) => x.kind === "RESEARCH");
  const frame = p.isFeatured ? "bg-gradient-to-br from-lilac via-spark to-deep p-[1.5px]" : "p-0";
  return (
    <article className={`group rounded-[var(--radius-card)] ${frame} transition-transform hover:-translate-y-0.5`} data-testid="profile-card">
      <Link
        href={`/s/${p.slug}`}
        className="flex h-full flex-col rounded-[calc(var(--radius-card)-1px)] border border-ink/10 bg-white p-5 shadow-[0_1px_0_rgba(37,40,41,0.04)] group-hover:shadow-lg group-hover:shadow-spark/10"
      >
        <div className="flex items-start gap-3">
          <Avatar name={p.displayName} isFeatured={p.isFeatured} />
          <div className="min-w-0">
            <h3 className="truncate font-semibold group-hover:text-spark">{p.displayName}</h3>
            <p className="truncate text-xs text-ink/70">{metaLine(p) || "Buildemics student"}</p>
          </div>
        </div>
        {p.isFeatured ? (
          <div className="mt-3">
            <ResearcherBadge />
          </div>
        ) : null}
        {p.headline ? <p className="mt-3 line-clamp-2 text-[15px] leading-snug font-medium">{p.headline}</p> : null}
        {p.isFeatured && p.researchTitle ? (
          <p className="mt-2 line-clamp-2 text-sm text-ink/70 italic">&ldquo;{p.researchTitle}&rdquo;</p>
        ) : research ? (
          <p className="mt-2 line-clamp-2 text-sm text-ink/70">Research: {research.title}</p>
        ) : null}
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-4" aria-label="Skills">
          {p.skills.slice(0, 4).map((s) => (
            <li key={s} className="chip">{s}</li>
          ))}
          {p.skills.length > 4 ? <li className="chip bg-chalk text-ink/70">+{p.skills.length - 4}</li> : null}
        </ul>
        {reasons?.length ? (
          <ul className="mt-3 space-y-0.5 border-t border-dashed border-ink/10 pt-3 text-xs text-ink/70" aria-label="Why this matched">
            {reasons.map((r) => (
              <li key={r}><span className="font-semibold text-spark">Match</span> {r}</li>
            ))}
          </ul>
        ) : null}
      </Link>
    </article>
  );
}
