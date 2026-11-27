import "server-only";

const ALG = "A256GCM";
const IV_BYTES = 12;

function toArrayBufferView(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy;
}

function getKey(): Uint8Array<ArrayBuffer> {
  const raw = process.env.GITHUB_TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("Missing GITHUB_TOKEN_ENCRYPTION_KEY env var.");
  const buf = Buffer.from(raw, "base64");
  if (buf.byteLength !== 32)
    throw new Error("GITHUB_TOKEN_ENCRYPTION_KEY must be 32 bytes (base64).");
  return toArrayBufferView(buf);
}

export async function encrypt(plaintext: string): Promise<Uint8Array> {
  const { CompactEncrypt } = await import("jose");
  const keyBytes = getKey();
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const enc = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext)
  );
  void CompactEncrypt; // jose imported for tree-shaking guard only
  const combined = new Uint8Array(iv.byteLength + enc.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(enc), iv.byteLength);
  return combined;
}

export async function decrypt(cipherBytes: Uint8Array): Promise<string> {
  const keyBytes = getKey();
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const iv = toArrayBufferView(cipherBytes.subarray(0, IV_BYTES));
  const data = toArrayBufferView(cipherBytes.subarray(IV_BYTES));
  const dec = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  return new TextDecoder().decode(dec);
}

export { ALG };
