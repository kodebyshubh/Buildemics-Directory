import type { Metadata } from "next";
import Link from "next/link";
import { isDemoEmail } from "@/lib/demo";
import { publishBlockers } from "@/lib/profile/edit-schema";
import { getOrCreateMyProfile } from "@/lib/profile/owner";
import { requireUser } from "@/lib/session";
import { ConsentControl, DeleteControl, PublishControl } from "./controls";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };

const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const user = await requireUser();
  const p = await getOrCreateMyProfile(user);
  const { deleted } = await searchParams;
  const isLive = p.status === "PUBLISHED" && p.consentGiven;
  const hasContent = Boolean(p.headline || p.skills.length || p.projects.length);
  const blockers = publishBlockers(p);

  const steps = [
    { n: 1, title: "Consent", done: p.consentGiven },
    { n: 2, title: "Upload", done: p.uploads.length > 0 || hasContent },
    { n: 3, title: "Review", done: hasContent },
    { n: 4, title: "Publish", done: isLive },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
      {deleted ? <p className="mb-6 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Your data was deleted.</p> : null}
      {isDemoEmail(user.email) ? (
        <p className="mb-6 rounded-2xl bg-lavender px-4 py-3 text-sm text-deep">
          You are using the shared demo account. Try the full flow; use &ldquo;Delete all my data&rdquo; to reset it.
        </p>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your directory profile</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Hi {p.fullName.split(" ")[0] || "there"}</h1>
          <p className="mt-1 text-ink/65">
            Status:{" "}
            <strong className={isLive ? "text-emerald-700" : "text-ink"} data-testid="profile-status">
              {isLive ? "Live in the directory" : "Private draft"}
            </strong>
            {isLive ? <> at <Link className="text-spark hover:underline" href={`/s/${p.slug}`}>/s/{p.slug}</Link></> : null}
          </p>
        </div>
        <Link href="/me/edit" className="btn-secondary" data-testid="edit-link">Edit profile</Link>
      </div>

      <ol className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Progress">
        {steps.map((s) => (
          <li key={s.n} className={`rounded-2xl p-4 ring-1 ring-inset ${s.done ? "bg-lavender ring-lilac/50" : "bg-white ring-ink/10"}`}>
            <span className={`text-xs font-semibold ${s.done ? "text-spark" : "text-ink/45"}`}>{s.done ? "Done" : `Step ${s.n}`}</span>
            <span className="mt-0.5 block font-semibold">{s.title}</span>
          </li>
        ))}
      </ol>

      <section className="card mt-8 p-6">
        <p className="eyebrow">Step 1</p>
        <h2 className="mt-1 mb-4 text-lg font-semibold">Consent</h2>
        <ConsentControl consentGiven={p.consentGiven} guardianConfirmed={p.guardianConfirmed} />
        {p.consentEvents.length ? (
          <details className="mt-4 text-sm text-ink/65">
            <summary className="cursor-pointer font-medium">Consent history ({p.consentEvents.length})</summary>
            <ul className="mt-2 space-y-1">
              {p.consentEvents.map((e) => (
                <li key={e.id}>
                  {e.action === "GRANTED" ? "Granted" : "Withdrawn"} on {fmt.format(e.createdAt)}
                  {e.action === "GRANTED" && e.guardianConfirmed ? " (guardian confirmed)" : ""}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <section className="card mt-6 p-6">
        <p className="eyebrow">Steps 2 and 3</p>
        <h2 className="mt-1 text-lg font-semibold">Upload and review</h2>
        <p className="mt-1 mb-4 text-sm text-ink/65">
          {hasContent
            ? `${p.skills.length} skills, ${p.projects.length} projects. Uploads: ${p.uploads.length}.`
            : "Upload your resume or describe your projects. AI drafts the card; you check it."}
        </p>
        <Link href="/me/edit" className="btn-primary">{hasContent ? "Review and edit" : "Upload and generate"}</Link>
      </section>

      <section className="card mt-6 p-6">
        <p className="eyebrow">Step 4</p>
        <h2 className="mt-1 mb-2 text-lg font-semibold">Publish</h2>
        {!isLive && blockers.length ? (
          <ul className="mb-4 list-disc pl-5 text-sm text-ink/65">{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
        ) : null}
        <PublishControl isLive={isLive} slug={p.slug} />
      </section>

      <section className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 text-sm font-semibold text-ink/70">Your data</h2>
        <DeleteControl />
      </section>
    </main>
  );
}
