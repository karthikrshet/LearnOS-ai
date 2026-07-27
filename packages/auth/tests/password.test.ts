import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../src/password.js";

describe("password policy", () => {
  it("hashes passwords with Argon2 and verifies the original value", async () => {
    const password = "CorrectHorseBatteryStaple!2026";
    const hashed = await hashPassword(password);

    expect(hashed).not.toBe(password);
    await expect(verifyPassword({ hash: hashed, password })).resolves.toBe(true);
  });

  it("rejects a different password against the same hash", async () => {
    const hashed = await hashPassword("CorrectHorseBatteryStaple!2026");

    await expect(verifyPassword({ hash: hashed, password: "wrong-password" })).resolves.toBe(false);
  });
});
