"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const DEMO_ACCOUNTS = [
  { email: "avery.chen@ajaia.test", name: "Avery Chen", hint: "Owns the planning notes" },
  { email: "jordan.lee@ajaia.test", name: "Jordan Lee", hint: "Can edit Avery's notes" },
  { email: "sam.rivera@ajaia.test", name: "Sam Rivera", hint: "Starts with no shares" },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState("folio-demo");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not sign in.");
      return;
    }
    router.push(searchParams.get("next") || "/");
    router.refresh();
  }

  return (
    <div className="folio-shell grid min-h-screen items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr]">
      <section>
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
          Folio
        </p>
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Shared drafts without the ceremony.
        </h1>
        <p className="mt-4 max-w-lg text-lg leading-8 text-[var(--muted)]">
          Create a document, import a file, and share it with a teammate. Folio keeps ownership
          obvious and editing focused.
        </p>
        <div className="mt-8 grid gap-3">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword("folio-demo");
              }}
              className="folio-card flex items-center justify-between px-4 py-3 text-left"
            >
              <span>
                <span className="block font-medium">{account.name}</span>
                <span className="text-sm text-[var(--muted)]">{account.email}</span>
              </span>
              <span className="text-sm text-[var(--muted)]">{account.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={onSubmit} className="folio-card p-6 sm:p-8">
        <h2 className="text-2xl font-semibold">Sign in</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Demo password for every seeded account: <strong>folio-demo</strong>
        </p>
        <label className="mt-6 block text-sm font-medium">
          Email
          <input
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Password
          <input
            type="password"
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error ? <p className="mt-4 text-sm text-[var(--danger)]">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-6 w-full rounded-xl bg-[var(--accent)] px-4 py-3 font-medium text-white hover:bg-[var(--accent-dark)] disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Continue"}
        </button>
      </form>
    </div>
  );
}
