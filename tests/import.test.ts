import { describe, expect, it } from "vitest";
import { htmlToPreview, textToHtml } from "../src/lib/html";
import { importFileToDocument } from "../src/lib/import";

describe("file import", () => {
  it("turns plain text into paragraph HTML", () => {
    expect(textToHtml("Hello\n\nWorld")).toBe("<p>Hello</p><p>World</p>");
  });

  it("imports markdown as a new editable document payload", async () => {
    const imported = await importFileToDocument({
      name: "team-offsite.md",
      size: 48,
      buffer: Buffer.from("# Team offsite\n\n- Align on priorities\n"),
    });
    expect(imported.title).toBe("team offsite");
    expect(imported.content).toContain("<h1>Team offsite</h1>");
    expect(imported.content).toContain("<li>Align on priorities</li>");
    expect(htmlToPreview(imported.content)).toContain("Team offsite");
  });
});
