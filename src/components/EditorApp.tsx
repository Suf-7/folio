"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Editor, EditorContent, useEditor } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { ShareDialog } from "@/components/ShareDialog";
import type { AccessRole, DocumentRecord, User } from "@/lib/types";

type SaveState = "saved" | "saving" | "unsaved" | "error";

export function EditorApp({ documentId }: { documentId: string }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [document, setDocument] = useState<DocumentRecord | null>(null);
  const [ownerName, setOwnerName] = useState("");
  const [access, setAccess] = useState<AccessRole | null>(null);
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [error, setError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const saveTimer = useRef<number | null>(null);
  const latest = useRef({ title: "", content: "" });
  const canEdit = access === "owner" || access === "editor";
  const canEditRef = useRef(false);
  const hydratedRef = useRef(false);
  canEditRef.current = canEdit;

  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: "<p></p>",
    onUpdate: ({ editor: current }) => {
      latest.current.content = current.getHTML();
      if (!hydratedRef.current || !canEditRef.current) return;
      setSaveState("unsaved");
      scheduleSave();
    },
  });

  const statusLabel = useMemo(() => {
    if (saveState === "saving") return "Saving…";
    if (saveState === "unsaved") return "Unsaved changes";
    if (saveState === "error") return "Could not save";
    return "Saved";
  }, [saveState]);

  async function persist() {
    if (!canEditRef.current) return;
    if (!latest.current.title.trim()) {
      setSaveState("error");
      setError("Title cannot be empty.");
      return;
    }
    setSaveState("saving");
    const response = await fetch(`/api/documents/${documentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: latest.current.title,
        content: latest.current.content,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setSaveState("error");
      setError(data.error || "Could not save this document.");
      return;
    }
    setSaveState("saved");
    setError("");
  }

  function scheduleSave() {
    if (!canEditRef.current) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void persist();
    }, 700);
  }

  useEffect(() => {
    async function load() {
      const [meResponse, docResponse] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/documents/${documentId}`),
      ]);
      if (meResponse.status === 401) {
        router.push("/login");
        return;
      }
      const me = await meResponse.json();
      const data = await docResponse.json();
      if (!docResponse.ok) {
        setError(data.error || "Could not open this document.");
        return;
      }
      setUser(me.user);
      setDocument(data.document);
      setAccess(data.access);
      setTitle(data.document.title);
      latest.current = { title: data.document.title, content: data.document.content };
      const usersResponse = await fetch("/api/users");
      const usersData = await usersResponse.json();
      const owner =
        data.document.ownerId === me.user.id
          ? me.user
          : (usersData.users || []).find((item: User) => item.id === data.document.ownerId);
      setOwnerName(owner?.name || "Owner");
    }
    void load();
  }, [documentId, router]);

  useEffect(() => {
    if (!editor || !document) return;
    hydratedRef.current = false;
    editor.commands.setContent(document.content, { emitUpdate: false });
    editor.setEditable(canEdit);
    latest.current.content = editor.getHTML();
    hydratedRef.current = true;
  }, [editor, document, canEdit]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, []);

  async function rename(nextTitle: string) {
    setTitle(nextTitle);
    latest.current.title = nextTitle;
    setSaveState("unsaved");
    scheduleSave();
  }

  async function removeDocument() {
    if (!window.confirm("Delete this document? This cannot be undone.")) return;
    const response = await fetch(`/api/documents/${documentId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error || "Could not delete this document.");
      return;
    }
    router.push("/");
  }

  if (error && !document) {
    return (
      <div className="folio-shell py-16">
        <p className="text-[var(--danger)]">{error}</p>
        <Link href="/" className="mt-4 inline-block text-[var(--accent)]">
          Back to documents
        </Link>
      </div>
    );
  }

  if (!document || !access) {
    return <div className="folio-shell py-16 text-[var(--muted)]">Opening document…</div>;
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-[rgba(243,239,230,0.92)] backdrop-blur">
        <div className="folio-shell flex flex-col gap-3 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Link href="/" className="text-sm font-semibold text-[var(--accent)]">
                Folio
              </Link>
              <input
                value={title}
                onChange={(event) => rename(event.target.value)}
                disabled={!canEdit}
                className="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-[var(--muted)]">{statusLabel}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                  access === "owner"
                    ? "bg-[#e5f4ee] text-[var(--accent)]"
                    : "bg-[#f8eadc] text-[var(--shared)]"
                }`}
              >
                {access === "owner" ? "Owned" : access ? `Shared · ${access}` : "…"}
              </span>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5"
              >
                Share
              </button>
              {access === "owner" ? (
                <button type="button" onClick={removeDocument} className="px-2 text-[var(--danger)]">
                  Delete
                </button>
              ) : null}
            </div>
          </div>
          {canEdit && editor ? <Toolbar editor={editor} /> : (
            <p className="text-sm text-[var(--muted)]">
              View only. {ownerName} shared this document with {user?.name || "you"}.
            </p>
          )}
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
        </div>
      </header>

      <main className="folio-shell py-8">
        <article className="folio-card px-6 py-8 sm:px-12">
          <EditorContent editor={editor} />
        </article>
      </main>

      {shareOpen ? (
        <ShareDialog
          documentId={documentId}
          ownerName={ownerName}
          canManage={access === "owner"}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const buttons = [
    { label: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Underline", active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "H1", active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "H2", active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "H3", active: editor.isActive("heading", { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Bullets", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbers", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
  ];

  return (
    <div className="flex flex-wrap gap-1">
      {buttons.map((button) => (
        <button
          key={button.label}
          type="button"
          onClick={button.run}
          className={`rounded-lg px-2.5 py-1.5 text-sm ${
            button.active ? "bg-[var(--accent)] text-white" : "bg-[var(--surface)] text-[var(--ink)]"
          }`}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
}
