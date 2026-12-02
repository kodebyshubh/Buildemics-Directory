"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMyDataAction, publishAction, setConsentAction, unpublishAction, type ActionResult } from "./actions";

function Result({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return (
    <div role="status" className={`mt-3 text-sm ${result.ok ? "text-emerald-800" : "text-red-700"}`}>
      {result.message}
      {result.errors?.length ? <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
    </div>
  );
}

type ConsentProps = { consentGiven: boolean; guardianConfirmed: boolean };

/** Step 1. Off by default; guardian confirmation required to turn on (DPDP Act, minors). */
export function ConsentControl({ consentGiven, guardianConfirmed }: ConsentProps) {
  const router = useRouter();
  const [guardian, setGuardian] = useState(guardianConfirmed);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, start] = useTransition();

  const submit = (consent: boolean) =>
    start(async () => {
      const r = await setConsentAction({ consent, guardianConfirmed: consent ? guardian : guardianConfirmed });
      setResult(r);
      if (r.ok && !consent) setGuardian(false);
      if (r.ok) router.refresh();
    });

  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-chalk/70 p-4">
        <input
          type="checkbox"
          role="switch"
          aria-checked={consentGiven}
          checked={consentGiven}
          disabled={isPending}
          onChange={(e) => submit(e.target.checked)}
          className="mt-1 h-5 w-5 accent-spark"
          data-testid="consent-toggle"
        />
        <span>
          <span className="block font-semibold">Show my profile in the Buildemics public directory</span>
          <span className="block text-sm text-ink/60">
            Off by default. You can turn it off any time; your page then disappears from the directory, search and AI indexes.
          </span>
        </span>
      </label>
      {!consentGiven ? (
        <label className="mt-3 flex cursor-pointer items-start gap-3 px-4 text-sm text-ink/75">
          <input
            type="checkbox"
            checked={guardian}
            onChange={(e) => setGuardian(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-spark"
            data-testid="guardian-check"
          />
          I am 18 or older, or my parent or guardian knows I am creating a public profile.
        </label>
      ) : null}
      <Result result={result} />
    </div>
  );
}

type PublishProps = { isLive: boolean; slug: string };

export function PublishControl({ isLive, slug }: PublishProps) {
  const router = useRouter();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) router.refresh();
    });

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {isLive ? (
          <>
            <a href={`/s/${slug}`} className="btn-primary">View live profile</a>
            <button type="button" className="btn-secondary" disabled={isPending} onClick={() => run(unpublishAction)} data-testid="unpublish">
              Unpublish
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" disabled={isPending} onClick={() => run(publishAction)} data-testid="publish">
            {isPending ? "Publishing..." : "Publish my profile"}
          </button>
        )}
      </div>
      <Result result={result} />
    </div>
  );
}

export function DeleteControl() {
  const [isArmed, setIsArmed] = useState(false);
  const [isPending, start] = useTransition();
  if (!isArmed) {
    return (
      <button type="button" className="btn-danger" onClick={() => setIsArmed(true)}>
        Delete all my data
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-900">
      This deletes your profile, projects, stored resume and consent history. It cannot be undone.
      <button type="button" className="btn-danger" disabled={isPending} onClick={() => start(() => deleteMyDataAction())}>
        {isPending ? "Deleting..." : "Yes, delete everything"}
      </button>
      <button type="button" className="btn-ghost" onClick={() => setIsArmed(false)}>Cancel</button>
    </div>
  );
}
