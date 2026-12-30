import "server-only";
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

const CHALLENGE_LIFETIME_MS = 2 * 60 * 1000;
const ALGORITHM = { name: "RSA-OAEP", hash: "SHA-256" };

type Keys = { publicKey: JsonWebKey; privateKey: CryptoKey; secret: Buffer; used: Map<string, number> };

async function createKeys(): Promise<Keys> {
  // 4096 bits, because a 128-character password can take up to 384 bytes.
  const pair = await crypto.subtle.generateKey(
    { ...ALGORITHM, modulusLength: 4096, publicExponent: new Uint8Array([1, 0, 1]) },
    false,
    ["encrypt", "decrypt"],
  );
  return {
    publicKey: await crypto.subtle.exportKey("jwk", pair.publicKey),
    privateKey: pair.privateKey,
    secret: randomBytes(32),
    used: new Map(),
  };
}

/**
 * Kept in memory only, and shared by the route and the actions, which Next.js bundles separately.
 * Running several web servers would need shared keys instead.
 */
const store = globalThis as typeof globalThis & { passwordKeys?: Promise<Keys> };
const getKeys = () => (store.passwordKeys ??= createKeys());

const sign = (keys: Keys, value: string) => createHmac("sha256", keys.secret).update(value).digest("base64url");

/** What the browser needs to encrypt one password. The challenge works once and expires soon. */
export async function createPasswordKey() {
  const keys = await getKeys();
  const value = `${Date.now() + CHALLENGE_LIFETIME_MS}.${randomUUID()}`;
  return { publicKey: keys.publicKey, challenge: `${value}.${sign(keys, value)}` };
}

/** Reads a form's encrypted password, or returns null if it is not encrypted, has expired or was used before. */
export async function decryptPassword(form: FormData, field = "password"): Promise<string | null> {
  const [challenge = "", encrypted = ""] = String(form.get(field) ?? "").split(":");
  const [expires = "", id = "", signature = ""] = challenge.split(".");
  const keys = await getKeys();

  const expected = Buffer.from(sign(keys, `${expires}.${id}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const now = Date.now();
  for (const [usedId, usedExpires] of keys.used) if (usedExpires <= now) keys.used.delete(usedId);
  if (Number(expires) <= now || keys.used.has(id)) return null;
  keys.used.set(id, Number(expires));

  try {
    const password = await crypto.subtle.decrypt(
      { name: "RSA-OAEP", label: new TextEncoder().encode(challenge) },
      keys.privateKey,
      Buffer.from(encrypted, "base64"),
    );
    return new TextDecoder().decode(password);
  } catch {
    return null;
  }
}

/** Shown when a password could not be read, for example because the server restarted in between. */
export const UNREADABLE_PASSWORD = "We couldn't read your password securely. Please enter it again.";
