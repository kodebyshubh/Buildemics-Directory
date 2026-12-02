"use client";

import { useState, type KeyboardEvent } from "react";

type Props = {
  id: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  max: number;
};

/** Chips with add (Enter or comma) and remove. */
export function TagInput({ id, values, onChange, placeholder, max }: Props) {
  const [draft, setDraft] = useState("");

  function commit() {
    const items = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const lower = new Set(values.map((v) => v.toLowerCase()));
    const added = items.filter((i) => !lower.has(i.toLowerCase())).map((i) => i.slice(0, 60));
    onChange([...values, ...added].slice(0, max));
    setDraft("");
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div className="input flex flex-wrap items-center gap-1.5 py-2">
      {values.map((v) => (
        <span key={v} className="chip gap-1">
          {v}
          <button
            type="button"
            aria-label={`Remove ${v}`}
            className="-mr-1 rounded-full px-1 text-deep/60 hover:bg-white hover:text-deep"
            onClick={() => onChange(values.filter((x) => x !== v))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKey}
        onBlur={commit}
        placeholder={values.length >= max ? "Limit reached" : placeholder}
        disabled={values.length >= max}
        className="min-w-[8rem] flex-1 bg-transparent py-0.5 text-[15px] outline-none placeholder:text-ink/55"
      />
    </div>
  );
}
