import type { AccessRole, ShareRole } from "./types";

export function resolveAccess(
  ownerId: string,
  userId: string,
  shareRole?: ShareRole | null,
): AccessRole | null {
  if (ownerId === userId) return "owner";
  if (shareRole === "editor" || shareRole === "viewer") return shareRole;
  return null;
}

export function canView(role: AccessRole | null): boolean {
  return role !== null;
}

export function canEdit(role: AccessRole | null): boolean {
  return role === "owner" || role === "editor";
}

export function canShare(role: AccessRole | null): boolean {
  return role === "owner";
}

export function canDelete(role: AccessRole | null): boolean {
  return role === "owner";
}
