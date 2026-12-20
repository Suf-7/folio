# Architecture note

Folio is a small collaborative document editor. The goal was a coherent product loop: create or import a draft, edit it with basic rich text, share it with a teammate, and reopen it later with formatting and access intact.

## What I prioritized

1. **A complete writing loop.** Creating, renaming, autosaving, and reopening documents mattered more than real-time co-editing. Simultaneous cursors would have consumed the timebox without making sharing or persistence more convincing.
2. **A sharing model people can explain.** Every document has one owner. The owner can grant `viewer` or `editor` access to another seeded user. Owned and shared documents are separated in the dashboard and labeled in the editor.
3. **Import as document creation.** Uploading `.txt`, `.md`, or `.docx` creates a new Folio document. That is more useful here than attaching opaque files to a draft.
4. **Persistence that survives refresh.** Local development uses SQLite. Production can use Postgres through `DATABASE_URL` so a hosted demo is not tied to an ephemeral filesystem.

## System shape

- **Next.js App Router** serves the UI and JSON route handlers from one project.
- **Session cookies** identify the current seeded user. This is intentionally lightweight: enough to demonstrate ownership and sharing without building a full identity system.
- **SQLite or Postgres** stores users, documents, and shares. Local SQLite uses Node's built-in `node:sqlite` module. Document bodies are saved as HTML from the editor, which preserves bold, italic, underline, headings, and lists.
- **TipTap** provides the editing surface and toolbar.

## Access rules

- Owners can edit, share, rename, and delete.
- Editors can rename and edit content.
- Viewers can open and read.
- Everyone else gets a not-found response, including on direct URLs.

## Deliberate limits

- No live multiplayer cursors or conflict-free merging. Last save wins, which is acceptable for this scope if save state is visible.
- No public link sharing. Access is granted to known users so the owned vs shared distinction stays obvious.
- Import is limited to `.txt`, `.md`, and `.docx`, with a 2 MB cap.
- Demo authentication uses seeded accounts rather than password reset, SSO, or email verification.
