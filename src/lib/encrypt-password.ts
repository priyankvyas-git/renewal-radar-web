/** Encrypts a password in the browser, so that it can't be read in the request. Only the web server can decrypt it. */
export async function encryptPassword(password: string): Promise<string> {
  // Browsers only offer encryption on HTTPS pages and localhost.
  if (!globalThis.crypto?.subtle) throw new Error("Encryption needs HTTPS or localhost");

  const response = await fetch("/api/password-key", { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not get the encryption key: ${response.status}`);
  const { publicKey, challenge }: { publicKey: JsonWebKey; challenge: string } = await response.json();

  const key = await crypto.subtle.importKey("jwk", publicKey, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const encode = (text: string) => new TextEncoder().encode(text);
  const encrypted = await crypto.subtle.encrypt(
    { name: "RSA-OAEP", label: encode(challenge) },
    key,
    encode(password),
  );
  return `${challenge}:${btoa(String.fromCharCode(...new Uint8Array(encrypted)))}`;
}
