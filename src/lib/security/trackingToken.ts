import crypto from "node:crypto";

function assertServerSide() {
  if (typeof window !== "undefined") {
    throw new Error("Status tracking token utilities are server-only.");
  }
}

/**
 * Generates an unguessable 256-bit cryptographic random tracking token
 * and its SHA-256 hash for database storage.
 */
export function generateStatusTrackingToken(): {
  rawToken: string;
  tokenHash: string;
} {
  assertServerSide();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashStatusTrackingToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Computes the deterministic SHA-256 hex hash of a public tracking token.
 */
export function hashStatusTrackingToken(rawToken: string): string {
  assertServerSide();
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}
