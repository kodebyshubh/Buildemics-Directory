"use client";

import { useRef, useState } from "react";
import type { ExtractedProfile } from "@/lib/ai/schema";

type Props = { onDraft: (draft: ExtractedProfile) => void };

/** Upload a resume and/or notes; the server returns an evidence-checked draft. */
export function ImportPanel({ onDraft }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  async function run() {
    const file = fileRef.current?.files?.[0];
    if (!file && notes.trim().length < 40) {
      setStatus({ kind: "error", text: "Choose a PDF or write at least a couple of sentences about your work." });
      return;
    }
    if (file && file.size > 4 * 1024 * 1024) {
      setStatus({ kind: "error", text: "PDF is larger than 4 MB." });
      return;
    }
    const body = new FormData();
    if (file) body.append("file", file);
    body.append("notes", notes);
    setIsBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/me/import", { method: "POST", body });
      const json = (await res.json()) as { ok: boolean; error?: string; draft?: ExtractedProfile };
      if (!json.ok || !json.draft) {
        setStatus({ kind: "error", text: json.error ?? "Something went wrong." });
        return;
      }
      onDraft(json.draft);
      const removed = json.draft.removedSkills.length;
      setStatus({
        kind: "ok",
        text: `Draft ready. Review every field below${removed ? `; ${removed} skill(s) not found in your upload were removed` : ""}. Nothing is public until you publish.`,
      });
    } catch {
      setStatus({ kind: "error", text: "Network error. Your form is unchanged, try again." });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="card overflow-hidden" aria-labelledby="import-heading">
      <div className="bg-gradient-to-r from-lilac/25 via-lavender to-white px-6 py-5">
        <p className="eyebrow">Step 2</p>
        <h2 id="import-heading" className="mt-1 text-lg font-semibold">Let AI draft your profile</h2>
        <p className="mt-1 text-sm text-ink/65">
          It only uses what is in your upload, and shows where each value came from. Scanned PDFs work too.
        </p>
      </div>
      <div className="grid gap-4 p-6 md:grid-cols-2">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-spark/30 bg-lavender/40 px-4 py-8 text-center hover:border-spark/60">
          <span className="text-sm font-semibold text-deep">{fileName ?? "Choose resume PDF"}</span>
          <span className="text-xs text-ink/55">PDF up to 4 MB. Stored privately, never shown publicly.</span>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            data-testid="resume-input"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
        </label>
        <div>
          <label htmlFor="notes" className="label">Or describe your projects (optional)</label>
          <textarea
            id="notes"
            rows={6}
            maxLength={8000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input resize-y"
            placeholder="e.g. I built a soil moisture sensor with Arduino for my school garden..."
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-ink/5 px-6 py-4 sm:flex-row sm:items-center">
        <button type="button" onClick={run} disabled={isBusy} className="btn-primary" data-testid="run-import">
          {isBusy ? "Reading your upload..." : "Generate draft"}
        </button>
        {status ? (
          <p role="status" className={`text-sm ${status.kind === "error" ? "text-red-700" : "text-emerald-800"}`}>
            {status.text}
          </p>
        ) : null}
      </div>
    </section>
  );
}
