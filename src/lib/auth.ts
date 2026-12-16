import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "mr_yummy_admin_session";

declare global {
  var __mrYummyDevSessionKey: string | undefined;
}

function getSessionSecret(): string {
  const fromEnv = process.env.ADMIN_SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (!globalThis.__mrYummyDevSessionKey) {
    globalThis.__mrYummyDevSessionKey = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__mrYummyDevSessionKey;
}

export interface AdminSessionPayload {
  userId: number;
  username: string;
  name: string;
  role: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash.startsWith("scrypt:")) {
    const legacy = crypto
      .createHash("sha256")
      .update(`mr-yummy-batna-salt:${password}`)
      .digest("hex");
    return storedHash === legacy;
  }
  const [, salt, hexHash] = storedHash.split(":");
  if (!salt || !hexHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(
  payload: Omit<AdminSessionPayload, "exp">
): string {
  const full: AdminSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString(
    "base64url"
  );
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): AdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = sign(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieName(): string {
  return COOKIE_NAME;
}

const failedAttempts = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(ip: string): boolean {
  const rec = failedAttempts.get(ip);
  if (!rec) return false;
  if (Date.now() > rec.resetAt) {
    failedAttempts.delete(ip);
    return false;
  }
  return rec.count >= 5;
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const rec = failedAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    failedAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

export function clearFailedAttempts(ip: string): void {
  failedAttempts.delete(ip);
}
