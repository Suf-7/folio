"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not create that account.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="docs-topbar">
        <Link href="/login" className="docs-brand">
          <span className="docs-logo">F</span>
          <span>Folio</span>
        </Link>
      </header>

      <div className="folio-shell grid items-start gap-8 py-12 lg:grid-cols-[1.05fr_0.95fr]">
        <section>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight">
            Create your Folio account.
          </h1>
          <p className="mt-4 max-w-lg text-lg leading-8 text-[var(--muted)]">
            Sign up with your name and email, then create documents and share them with teammates.
          </p>
        </section>

        <form onSubmit={onSubmit} className="folio-card p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">Create account</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[var(--accent)]">
              Sign in
            </Link>
          </p>
          <label className="mt-6 block text-sm font-medium">
            Name
            <input
              className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
            />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Email
            <input
              className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Password
            <input
              type="password"
              className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
            />
          </label>
          <p className="mt-2 text-xs text-[var(--muted)]">Use at least 8 characters.</p>
          {error ? <p className="mt-4 text-sm text-[var(--danger)]">{error}</p> : null}
          <button type="submit" disabled={pending} className="share-btn mt-6 w-full disabled:opacity-60">
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
