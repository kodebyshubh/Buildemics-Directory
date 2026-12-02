"use client";

import { useState } from "react";

type Props = { url: string; title: string };

export function ShareButton({ url, title }: Props) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User closed the share sheet; fall through to copy.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <button type="button" onClick={share} className="btn-secondary" data-testid="share">
      {copied ? "Link copied" : "Share profile"}
    </button>
  );
}
