import { expect, it } from "vitest";
import { hashPassword, newSalt } from "./password";

it("hashes with a salt and never returns the password", async () => {
  const salt = newSalt();
  const hash = await hashPassword("demo-pass", salt);
  expect(hash).toMatch(/^[0-9a-f]{64}$/);
  expect(await hashPassword("demo-pass", salt)).toBe(hash);
  expect(await hashPassword("demo-pass", newSalt())).not.toBe(hash);
});
