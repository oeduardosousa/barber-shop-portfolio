const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));

/** PBKDF2, so the demo never writes a typed password to storage. Needs HTTPS or localhost. */
export async function hashPassword(password: string, salt: string) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode(salt), iterations: 100_000 }, key, 256);
  return hex(new Uint8Array(bits));
}
