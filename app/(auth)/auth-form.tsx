"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { demoLoginAction, loginAction, signupAction, type AuthState } from "./actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Please wait..." : label}
    </button>
  );
}

function DemoButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary w-full" disabled={pending} data-testid="demo-login">
      {pending ? "Opening demo..." : "Try the demo student account"}
    </button>
  );
}

interface AuthFormProps {
  mode: "login" | "signup";
  next?: string;
}

export function AuthForm({ mode, next }: AuthFormProps) {
  const [state, action] = useActionState<AuthState, FormData>(mode === "login" ? loginAction : signupAction, { error: null });
  const isSignup = mode === "signup";

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4" noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {isSignup ? (
          <div>
            <label htmlFor="name" className="label">Full name</label>
            <input id="name" name="name" className="input" autoComplete="name" required />
          </div>
        ) : null}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            className="input"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {isSignup ? <p className="mt-1 text-xs text-ink/70">At least 8 characters.</p> : null}
        </div>
        {state.error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}
        <Submit label={isSignup ? "Create account" : "Log in"} />
      </form>

      <div className="flex items-center gap-3 text-xs text-ink/70">
        <span className="h-px flex-1 bg-ink/10" /> or <span className="h-px flex-1 bg-ink/10" />
      </div>

      <form action={demoLoginAction}>
        <DemoButton />
        <p className="mt-2 text-center text-xs text-ink/70">Shared test account. Anything you publish there is public until you remove it.</p>
      </form>

      <p className="text-center text-sm text-ink/70">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link className="font-semibold text-spark hover:underline" href={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
