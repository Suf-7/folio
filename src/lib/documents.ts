import { randomUUID } from "crypto";
import { canDelete, canEdit, canShare, canView, resolveAccess } from "./access";
import { query, queryOne } from "./db";
import { htmlToPreview } from "./html";
import type {
  AccessRole,
  DocumentListItem,
  DocumentRecord,
  ShareRecord,
  ShareRole,
  User,
} from "./types";
import { normalizeContent, normalizeTitle, parseShareRole } from "./validation";

type DocumentRow = {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
  updated_by: string;
};

type ListRow = DocumentRow & {
  owner_name: string;
  updated_by_name: string;
  share_role: ShareRole | null;
};

function mapDocument(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    ownerId: row.owner_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

async function getShareRole(documentId: string, userId: string): Promise<ShareRole | null> {
  const row = await queryOne<{ role: ShareRole }>(
    "SELECT role FROM shares WHERE document_id = ? AND user_id = ?",
    [documentId, userId],
  );
  return row?.role ?? null;
}

export async function getDocumentAccess(
  documentId: string,
  userId: string,
): Promise<{ document: DocumentRecord; access: AccessRole } | null> {
  const row = await queryOne<DocumentRow>("SELECT * FROM documents WHERE id = ?", [documentId]);
  if (!row) return null;
  const shareRole = await getShareRole(documentId, userId);
  const access = resolveAccess(row.owner_id, userId, shareRole);
  if (!canView(access) || !access) return null;
  return { document: mapDocument(row), access };
}

export async function listDocuments(userId: string): Promise<DocumentListItem[]> {
  const rows = await query<ListRow>(
    `SELECT d.*, owner.name as owner_name, editor.name as updated_by_name, s.role as share_role
     FROM documents d
     JOIN users owner ON owner.id = d.owner_id
     JOIN users editor ON editor.id = d.updated_by
     LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = ?
     WHERE d.owner_id = ? OR s.user_id = ?
     ORDER BY d.updated_at DESC`,
    [userId, userId, userId],
  );

  return rows.map((row) => {
    const access = resolveAccess(row.owner_id, userId, row.share_role) ?? "viewer";
    return {
      id: row.id,
      title: row.title,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      updatedAt: row.updated_at,
      updatedByName: row.updated_by_name,
      access,
      preview: htmlToPreview(row.content),
    };
  });
}

export async function createDocument(
  user: User,
  input?: { title?: unknown; content?: unknown },
): Promise<DocumentRecord> {
  const now = new Date().toISOString();
  const document: DocumentRecord = {
    id: randomUUID(),
    title: input?.title === undefined ? "Untitled document" : normalizeTitle(input.title),
    content:
      input?.content === undefined ? "<p></p>" : normalizeContent(String(input.content ?? "")),
    ownerId: user.id,
    createdAt: now,
    updatedAt: now,
    updatedBy: user.id,
  };

  await query(
    `INSERT INTO documents (id, title, content, owner_id, created_at, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      document.id,
      document.title,
      document.content,
      document.ownerId,
      document.createdAt,
      document.updatedAt,
      document.updatedBy,
    ],
  );
  return document;
}

export async function updateDocument(
  documentId: string,
  user: User,
  input: { title?: unknown; content?: unknown },
): Promise<DocumentRecord> {
  const current = await getDocumentAccess(documentId, user.id);
  if (!current) {
    const error = new Error("Document not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!canEdit(current.access)) {
    const error = new Error("You can view this document, but you cannot edit it.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }

  const title = input.title === undefined ? current.document.title : normalizeTitle(input.title);
  const content =
    input.content === undefined ? current.document.content : normalizeContent(input.content);
  const updatedAt = new Date().toISOString();

  await query(
    "UPDATE documents SET title = ?, content = ?, updated_at = ?, updated_by = ? WHERE id = ?",
    [title, content, updatedAt, user.id, documentId],
  );

  return {
    ...current.document,
    title,
    content,
    updatedAt,
    updatedBy: user.id,
  };
}

export async function deleteDocument(documentId: string, user: User): Promise<void> {
  const current = await getDocumentAccess(documentId, user.id);
  if (!current) {
    const error = new Error("Document not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!canDelete(current.access)) {
    const error = new Error("Only the owner can delete this document.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }
  await query("DELETE FROM shares WHERE document_id = ?", [documentId]);
  await query("DELETE FROM documents WHERE id = ?", [documentId]);
}

export async function listShares(documentId: string, user: User): Promise<ShareRecord[]> {
  const current = await getDocumentAccess(documentId, user.id);
  if (!current) {
    const error = new Error("Document not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!canShare(current.access) && current.access !== "editor" && current.access !== "viewer") {
    const error = new Error("You do not have access to this document.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }

  const rows = await query<{ user_id: string; name: string; email: string; role: ShareRole }>(
    `SELECT u.id as user_id, u.name as name, u.email as email, s.role as role
     FROM shares s
     JOIN users u ON u.id = s.user_id
     WHERE s.document_id = ?
     ORDER BY u.name`,
    [documentId],
  );
  return rows.map((row) => ({
    userId: row.user_id,
    name: row.name,
    email: row.email,
    role: row.role,
  }));
}

export async function shareDocument(
  documentId: string,
  user: User,
  targetEmail: unknown,
  roleInput: unknown,
): Promise<ShareRecord> {
  const current = await getDocumentAccess(documentId, user.id);
  if (!current) {
    const error = new Error("Document not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!canShare(current.access)) {
    const error = new Error("Only the owner can share this document.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }

  const email = String(targetEmail ?? "")
    .trim()
    .toLowerCase();
  const role = parseShareRole(roleInput);
  const target = await queryOne<User>("SELECT id, email, name FROM users WHERE email = ?", [email]);
  if (!target) {
    throw new Error("No Folio user found with that email.");
  }
  if (target.id === user.id) {
    throw new Error("You already own this document.");
  }

  const now = new Date().toISOString();
  const existing = await getShareRole(documentId, target.id);
  if (existing) {
    await query("UPDATE shares SET role = ? WHERE document_id = ? AND user_id = ?", [
      role,
      documentId,
      target.id,
    ]);
  } else {
    await query(
      "INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)",
      [documentId, target.id, role, now],
    );
  }

  return { userId: target.id, name: target.name, email: target.email, role };
}

export async function revokeShare(
  documentId: string,
  user: User,
  targetUserId: string,
): Promise<void> {
  const current = await getDocumentAccess(documentId, user.id);
  if (!current) {
    const error = new Error("Document not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!canShare(current.access)) {
    const error = new Error("Only the owner can change sharing.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }
  await query("DELETE FROM shares WHERE document_id = ? AND user_id = ?", [
    documentId,
    targetUserId,
  ]);
}
