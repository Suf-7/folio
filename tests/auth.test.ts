import { beforeEach, describe, expect, it } from "vitest";
import { authenticate, registerUser } from "../src/lib/auth";
import { resetDbForTests } from "../src/lib/db";

describe("account registration", () => {
  beforeEach(async () => {
    await resetDbForTests();
  });

  it("creates an account that can sign in", async () => {
    const created = await registerUser("Riley Ng", "Riley.Ng@example.com", "folio-pass");
    expect(created.email).toBe("riley.ng@example.com");

    const signedIn = await authenticate("riley.ng@example.com", "folio-pass");
    expect(signedIn.id).toBe(created.id);
    expect(signedIn.name).toBe("Riley Ng");
  });

  it("rejects duplicate emails and short passwords", async () => {
    await expect(registerUser("Avery Chen", "avery.chen@ajaia.test", "folio-demo")).rejects.toThrow(
      /already exists/i,
    );
    await expect(registerUser("Riley Ng", "riley.ng@example.com", "short")).rejects.toThrow(
      /at least 8/i,
    );
  });
});
