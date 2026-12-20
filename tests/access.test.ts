import { describe, expect, it } from "vitest";
import { canDelete, canEdit, canShare, resolveAccess } from "../src/lib/access";

describe("document access", () => {
  it("treats the owner as fully privileged", () => {
    const role = resolveAccess("owner-1", "owner-1", null);
    expect(role).toBe("owner");
    expect(canEdit(role)).toBe(true);
    expect(canShare(role)).toBe(true);
    expect(canDelete(role)).toBe(true);
  });

  it("lets an editor change content but not sharing", () => {
    const role = resolveAccess("owner-1", "user-2", "editor");
    expect(role).toBe("editor");
    expect(canEdit(role)).toBe(true);
    expect(canShare(role)).toBe(false);
    expect(canDelete(role)).toBe(false);
  });

  it("blocks strangers and keeps viewers read-only", () => {
    expect(resolveAccess("owner-1", "user-3", null)).toBeNull();
    const viewer = resolveAccess("owner-1", "user-3", "viewer");
    expect(canEdit(viewer)).toBe(false);
    expect(canShare(viewer)).toBe(false);
  });
});
