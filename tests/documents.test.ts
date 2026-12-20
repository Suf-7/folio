import { beforeEach, describe, expect, it } from "vitest";
import { findUserById } from "../src/lib/auth";
import { resetDbForTests } from "../src/lib/db";
import {
  createDocument,
  getDocumentAccess,
  listDocuments,
  shareDocument,
  updateDocument,
} from "../src/lib/documents";

describe("document persistence and sharing", () => {
  beforeEach(async () => {
    await resetDbForTests();
  });

  it("lets an owner share a document and blocks unrelated users", async () => {
    const avery = await findUserById("user_avery");
    const jordan = await findUserById("user_jordan");
    const sam = await findUserById("user_sam");
    expect(avery && jordan && sam).toBeTruthy();

    const document = await createDocument(avery!, {
      title: "Launch checklist",
      content: "<p>Ship sharing</p>",
    });

    await shareDocument(document.id, avery!, jordan!.email, "editor");

    const jordanView = await getDocumentAccess(document.id, jordan!.id);
    expect(jordanView?.access).toBe("editor");

    const updated = await updateDocument(document.id, jordan!, {
      content: "<p>Jordan updated the checklist</p>",
    });
    expect(updated.content).toContain("Jordan updated");

    const samView = await getDocumentAccess(document.id, sam!.id);
    expect(samView).toBeNull();

    const jordanDocs = await listDocuments(jordan!.id);
    expect(jordanDocs.some((item) => item.id === document.id && item.access === "editor")).toBe(
      true,
    );
  });
});
