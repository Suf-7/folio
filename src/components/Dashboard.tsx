"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import type { DocumentListItem, User } from "@/lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const [meResponse, docsResponse] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/documents"),
    ]);
    if (meResponse.status === 401 || docsResponse.status === 401) {
      router.push("/login");
      return;
    }
    const me = await meResponse.json();
    const docs = await docsResponse.json();
    if (!docsResponse.ok) {
      setError(docs.error || "Could not load documents.");
      return;
    }
    setUser(me.user);
    setDocuments(docs.documents);
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return documents;
    return documents.filter((document) =>
      `${document.title} ${document.preview} ${document.ownerName}`.toLowerCase().includes(needle),
    );
  }, [documents, query]);

  const owned = filtered.filter((document) => document.access === "owner");
  const shared = filtered.filter((document) => document.access !== "owner");

  async function createDocument() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/documents", { method: "POST" });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not create a document.");
      return;
    }
    router.push(`/docs/${data.document.id}`);
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/documents/import", { method: "POST", body: form });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not import that file.");
      return;
    }
    router.push(`/docs/${data.document.id}`);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="folio-shell py-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Folio</p>
          <h1 className="mt-1 text-3xl font-semibold">Your documents</h1>
          <p className="mt-1 text-[var(--muted)]">
            {user ? `Signed in as ${user.name}` : "Loading workspace…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium">
            Import file
            <input
              type="file"
              accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={importFile}
              disabled={busy}
            />
          </label>
          <button
            type="button"
            onClick={createDocument}
            disabled={busy}
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            New document
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search documents"
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 sm:max-w-sm"
        />
        <p className="text-sm text-[var(--muted)]">
          Import supports <strong>.txt</strong>, <strong>.md</strong>, and <strong>.docx</strong> up to 2 MB.
        </p>
      </div>

      {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}

      <Section title="Owned by you" empty="Create a document or import a file to get started." documents={owned} />
      <Section
        title="Shared with you"
        empty="When a teammate shares a draft, it will show up here."
        documents={shared}
      />
    </div>
  );
}

function Section({
  title,
  empty,
  documents,
}: {
  title: string;
  empty: string;
  documents: DocumentListItem[];
}) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span className="text-sm text-[var(--muted)]">{documents.length}</span>
      </div>
      {documents.length === 0 ? (
        <div className="folio-card px-5 py-8 text-[var(--muted)]">{empty}</div>
      ) : (
        <div className="grid gap-3">
          {documents.map((document) => (
            <Link key={document.id} href={`/docs/${document.id}`} className="folio-card block px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-medium">{document.title}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                    document.access === "owner"
                      ? "bg-[#e5f4ee] text-[var(--accent)]"
                      : "bg-[#f8eadc] text-[var(--shared)]"
                  }`}
                >
                  {document.access === "owner" ? "Owned" : `Shared · ${document.access}`}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                {document.preview || "Empty document"}
              </p>
              <p className="mt-3 text-xs text-[var(--muted)]">
                {document.access === "owner" ? "You" : document.ownerName} · Updated {formatDate(document.updatedAt)} by{" "}
                {document.updatedByName}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
