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

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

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
    return "Saved to Folio";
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
    <div className="min-h-screen bg-[var(--canvas)]">
      <header className="sticky top-0 z-10 bg-[var(--surface)]">
        <div className="flex flex-wrap items-center gap-3 px-4 py-2">
          <Link href="/" className="docs-logo" title="Folio home">
            F
          </Link>
          <div className="min-w-0 flex-1">
            <input
              value={title}
              onChange={(event) => rename(event.target.value)}
              disabled={!canEdit}
              className="w-full max-w-xl bg-transparent text-lg outline-none"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
              <span>{statusLabel}</span>
              <span className={`badge ${access === "owner" ? "owned" : "shared"}`}>
                {access === "owner" ? "Owned" : `Shared · ${access}`}
              </span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {access === "owner" ? (
              <button type="button" onClick={removeDocument} className="ghost-btn text-sm">
                Delete
              </button>
            ) : null}
            <button type="button" onClick={() => setShareOpen(true)} className="share-btn">
              Share
            </button>
            {user ? (
              <span className="docs-avatar" title={user.name}>
                {initials(user.name)}
              </span>
            ) : null}
          </div>
        </div>
        {canEdit && editor ? (
          <Toolbar editor={editor} />
        ) : (
          <p className="border-b border-[var(--line)] px-4 py-2 text-sm text-[var(--muted)]">
            View only. {ownerName} shared this document with {user?.name || "you"}.
          </p>
        )}
        {error ? <p className="px-4 py-2 text-sm text-[var(--danger)]">{error}</p> : null}
      </header>

      <main>
        <article className="editor-page">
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
    { label: "B", title: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "I", title: "Italic", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "U", title: "Underline", active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "H1", title: "Heading 1", active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "H2", title: "Heading 2", active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "H3", title: "Heading 3", active: editor.isActive("heading", { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "• List", title: "Bulleted list", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "1. List", title: "Numbered list", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
  ];

  return (
    <div className="editor-toolbar">
      {buttons.map((button) => (
        <button
          key={button.title}
          type="button"
          title={button.title}
          onClick={button.run}
          className={`toolbar-btn ${button.active ? "active" : ""} ${
            button.label === "B" ? "font-bold" : button.label === "I" ? "italic" : button.label === "U" ? "underline" : ""
          }`}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
}
