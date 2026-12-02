type Flag = { status: string; note?: string | null; evidence?: string | null } | undefined;

const STYLES: Record<string, { label: string; cls: string }> = {
  verified: { label: "Found in your upload", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  unverified: { label: "Please check", cls: "bg-amber-50 text-amber-900 ring-amber-200" },
  generated: { label: "Written by AI", cls: "bg-lavender text-deep ring-lilac/50" },
  removed: { label: "Some items removed", cls: "bg-sky-50 text-sky-900 ring-sky-200" },
  missing: { label: "Not found", cls: "bg-ink/5 text-ink/70 ring-ink/10" },
  edited: { label: "Edited by you", cls: "bg-white text-ink/70 ring-ink/15" },
};

/** Shows how the AI got a value, with the quote from the source as a tooltip/detail. */
export function FlagBadge({ flag }: { flag: Flag }) {
  if (!flag) return null;
  const s = STYLES[flag.status];
  if (!s) return null;
  const detail = [flag.note, flag.evidence ? `Source: "${flag.evidence}"` : null].filter(Boolean).join(" ");
  return (
    <span
      className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}
      title={detail || undefined}
      data-flag={flag.status}
    >
      {s.label}
    </span>
  );
}

export function FlagNote({ flag }: { flag: Flag }) {
  if (!flag || flag.status === "edited") return null;
  const parts = [flag.note, flag.evidence ? `Source: "${flag.evidence}"` : null].filter(Boolean);
  if (!parts.length) return null;
  return <p className="mt-1 text-xs text-ink/70">{parts.join(" ")}</p>;
}
