export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_LENGTH = 500_000;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const ALLOWED_UPLOAD_EXTENSIONS = [".txt", ".md", ".docx"] as const;

export function normalizeTitle(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Title must be text.");
  }
  const title = value.trim().replace(/\s+/g, " ");
  if (!title) {
    throw new Error("Title cannot be empty.");
  }
  if (title.length > MAX_TITLE_LENGTH) {
    throw new Error(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }
  return title;
}

export function normalizeContent(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Document content must be HTML text.");
  }
  if (value.length > MAX_CONTENT_LENGTH) {
    throw new Error("Document is too large to save.");
  }
  return value;
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Email must be text.");
  }
  const email = value.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    throw new Error("Enter a valid email address.");
  }
  return email;
}

export function normalizeName(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Name must be text.");
  }
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 2) {
    throw new Error("Enter your name.");
  }
  if (name.length > 80) {
    throw new Error("Name must be 80 characters or fewer.");
  }
  return name;
}

export function normalizePassword(value: unknown): string {
  if (typeof value !== "string" || !value) {
    throw new Error("Enter a password.");
  }
  if (value.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }
  if (value.length > 72) {
    throw new Error("Password must be 72 characters or fewer.");
  }
  return value;
}

export function parseShareRole(value: unknown): "viewer" | "editor" {
  if (value === "viewer" || value === "editor") return value;
  throw new Error("Share role must be viewer or editor.");
}

export function getUploadExtension(filename: string): string {
  const index = filename.lastIndexOf(".");
  if (index < 0) return "";
  return filename.slice(index).toLowerCase();
}

export function assertAllowedUpload(filename: string, size: number): string {
  const extension = getUploadExtension(filename);
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(extension as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    throw new Error("Upload a .txt, .md, or .docx file.");
  }
  if (size <= 0) {
    throw new Error("The uploaded file is empty.");
  }
  if (size > MAX_UPLOAD_BYTES) {
    throw new Error("Files must be 2 MB or smaller.");
  }
  return extension;
}

export function titleFromFilename(filename: string): string {
  const base = filename.replace(/^.*[\\/]/, "").replace(/\.[^.]+$/, "");
  const cleaned = base.replace(/[_-]+/g, " ").trim();
  return cleaned ? cleaned.slice(0, MAX_TITLE_LENGTH) : "Imported document";
}
