import { describe, expect, it } from "vitest";
import {
  assertAllowedUpload,
  normalizeTitle,
  titleFromFilename,
} from "../src/lib/validation";

describe("validation", () => {
  it("rejects empty titles and unsupported uploads", () => {
    expect(() => normalizeTitle("   ")).toThrow(/empty/i);
    expect(() => assertAllowedUpload("notes.pdf", 1200)).toThrow(/txt, .md, or .docx/i);
    expect(() => assertAllowedUpload("notes.txt", 0)).toThrow(/empty/i);
  });

  it("builds a readable title from a filename", () => {
    expect(titleFromFilename("Q1_planning-notes.md")).toBe("Q1 planning notes");
  });
});
