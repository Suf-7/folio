"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import type { DocumentListItem, User } from "@/lib/types";

type Filter = "anyone" | "owned" | "shared";

const TEMPLATES = [
  {
    id: "meeting",
    name: "Meeting notes",
    title: "Meeting notes",
    content:
      "<h1>Meeting notes</h1><p>Date:</p><h2>Attendees</h2><ul><li></li></ul><h2>Decisions</h2><ul><li></li></ul><h2>Next steps</h2><ol><li></li></ol>",
  },
  {
    id: "brief",
    name: "Project brief",
    title: "Project brief",
    content:
      "<h1>Project brief</h1><h2>Goal</h2><p></p><h2>Scope</h2><ul><li></li></ul><h2>Owners</h2><p></p>",
  },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function Dashboard() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("anyone");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
      return;
    }
    setUser(me.user);
    setDocuments(docs.documents);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return documents.filter((document) => {
      const matchesQuery = `${document.title} ${document.preview} ${document.ownerName}`
        .toLowerCase()
        .includes(needle);
      const matchesFilter =
        filter === "anyone" ||
        (filter === "owned" && document.access === "owner") ||
        (filter === "shared" && document.access !== "owner");
      return matchesQuery && matchesFilter;
    });
  }, [documents, query, filter]);

  async function createDocument(payload?: { title?: string; content?: string }) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/documents", {
      method: "POST",
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    });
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
    <div className="docs-home">
      <header className="docs-topbar">
        <Link href="/" className="docs-brand">
          <span className="docs-logo">F</span>
          <span>Folio</span>
        </Link>
        <label className="docs-search">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
          />
        </label>
        <div className="docs-user">
          {user ? (
            <>
              <span className="docs-user-name text-sm text-[var(--muted)]">{user.name}</span>
              <span className="docs-avatar" title={user.name}>
                {initials(user.name)}
              </span>
            </>
          ) : null}
          <button type="button" className="ghost-btn text-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <section className="template-band">
        <div className="folio-shell">
          <div className="template-head">
            <h2>Start a new document</h2>
            <p className="text-sm text-[var(--muted)]">
              Import .txt, .md, or .docx up to 2 MB
            </p>
          </div>
          <div className="template-row">
            <button
              type="button"
              className="template-card"
              onClick={() => createDocument()}
              disabled={busy}
            >
              <div className="template-preview">
                <span className="template-plus">+</span>
              </div>
              <strong>Blank document</strong>
            </button>
            <button
              type="button"
              className="template-card"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
            >
              <div className="template-preview px-4 text-center text-sm text-[var(--muted)]">
                Upload a draft and turn it into an editable Folio document.
              </div>
              <strong>Import file</strong>
              <span>.txt, .md, .docx</span>
            </button>
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                className="template-card"
                onClick={() => createDocument({ title: template.title, content: template.content })}
                disabled={busy}
              >
                <div className="template-preview items-start justify-start p-4 text-left text-xs leading-5 text-[var(--muted)]">
                  {template.name}
                </div>
                <strong>{template.name}</strong>
              </button>
            ))}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={importFile}
            disabled={busy}
          />
        </div>
      </section>

      <section className="recent-wrap">
        <div className="folio-shell">
          <div className="recent-head">
            <h2>Recent documents</h2>
            <select
              className="filter-select"
              value={filter}
              onChange={(event) => setFilter(event.target.value as Filter)}
            >
              <option value="anyone">Owned by anyone</option>
              <option value="owned">Owned by me</option>
              <option value="shared">Shared with me</option>
            </select>
          </div>

          {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}

          {loading ? (
            <div className="folio-card px-5 py-10 text-[var(--muted)]">Loading documents…</div>
          ) : filtered.length === 0 ? (
            <div className="folio-card px-5 py-10 text-[var(--muted)]">
              {documents.length === 0
                ? "Create a document or import a file to get started."
                : "No documents match this search or filter."}
            </div>
          ) : (
            <div className="doc-grid">
              {filtered.map((document) => (
                <Link key={document.id} href={`/docs/${document.id}`} className="doc-card">
                  <div className="doc-thumb">{document.preview || "Empty document"}</div>
                  <div className="doc-footer">
                    <span
                      className={`doc-file-icon ${document.access === "owner" ? "" : "shared"}`}
                    />
                    <div className="min-w-0">
                      <span className="doc-title truncate">{document.title}</span>
                      <div className="mt-1 flex flex-col gap-1">
                        <span className={`badge w-fit ${document.access === "owner" ? "owned" : "shared"}`}>
                          {document.access === "owner" ? "Owned" : `Shared · ${document.access}`}
                        </span>
                        <span className="doc-meta">
                          {document.access === "owner" ? "You" : document.ownerName} ·{" "}
                          {formatDate(document.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
