import type { ReactNode } from "react";

type Props = { title: string; subtitle: string; children: ReactNode };

export function AuthShell({ title, subtitle, children }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-14">
      <div className="card p-7 shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-ink/65">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
