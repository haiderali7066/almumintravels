import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "almumin_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface AdminSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: "admin";
  source: "env" | "db";
  iat: number;
  exp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __almuminSessionSecret: string | undefined;
  // eslint-disable-next-line no-var
  var __almuminLoginAttempts: Map<string, number[]> | undefined;
}

function getSessionSecret(): string {
  const configured =
    process.env.SESSION_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured) return configured;

  // On serverless platforms (e.g. Vercel), different lambda instances don't share
  // globalThis memory. Derive a deterministic per-deployment key from existing
  // server secrets so active sessions remain valid across cold starts.
  const stableMaterial =
    process.env.ADMIN_PASSWORD?.trim() || process.env.MONGODB_URI?.trim();
  if (stableMaterial) {
    return crypto
      .createHmac("sha256", "almumin-travels-session-v1")
      .update(stableMaterial)
      .digest("hex");
  }

  if (!globalThis.__almuminSessionSecret) {
    globalThis.__almuminSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__almuminSessionSecret;
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromBase64Url(input: string): Buffer {
  const padded = input + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

export function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL?.trim() || "admin@almumintravels.co.uk").toLowerCase();
}

export function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function signAdminSession(
  user: Omit<AdminSessionPayload, "iat" | "exp">
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest();
  return `${encodedPayload}.${toBase64Url(sig)}`;
}

export function verifyAdminSessionToken(
  token: string | null | undefined
): AdminSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encodedPayload)
      .digest();
    const providedSig = fromBase64Url(encodedSig);

    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const payload = JSON.parse(
      fromBase64Url(encodedPayload).toString("utf8")
    ) as Partial<AdminSessionPayload>;

    if (
      !payload ||
      payload.role !== "admin" ||
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) return null;

    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Administrator",
      role: "admin",
      source: payload.source === "env" ? "env" : "db",
      iat: typeof payload.iat === "number" ? payload.iat : now,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function verifySameOriginRequest(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const forwardedHost = request.headers
        .get("x-forwarded-host")
        ?.split(",")[0]
        ?.trim()
        .toLowerCase();
      const host = request.headers.get("host")?.trim().toLowerCase();
      return originHost === forwardedHost || originHost === host;
    } catch {
      return false;
    }
  }

  const requestedWith = request.headers.get("x-requested-with");
  return Boolean(requestedWith && requestedWith.toLowerCase() === "xmlhttprequest");
}

export function getAdminSessionFromRequest(
  request: NextRequest,
  options?: { requireCsrfCheck?: boolean }
): { session: AdminSessionPayload | null; authMode: "bearer" | "cookie" | "none" } {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    const session = verifyAdminSessionToken(token);
    if (session) return { session, authMode: "bearer" };
  }

  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (cookieToken) {
    if (options?.requireCsrfCheck && !verifySameOriginRequest(request)) {
      return { session: null, authMode: "none" };
    }
    const session = verifyAdminSessionToken(cookieToken);
    if (session) return { session, authMode: "cookie" };
  }

  return { session: null, authMode: "none" };
}

export function requireAdmin(request: NextRequest): {
  session: AdminSessionPayload | null;
  errorResponse?: NextResponse;
} {
  const { session } = getAdminSessionFromRequest(request, {
    requireCsrfCheck: true,
  });

  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Please sign in as admin." },
        { status: 401 }
      ),
    };
  }

  return { session };
}

function getCookieSecurityFlags(request?: NextRequest): {
  isHttps: boolean;
  useCrossSiteCookie: boolean;
} {
  const forwardedProto = request?.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const host = (
    request?.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request?.headers.get("host")?.trim() ||
    ""
  ).toLowerCase();

  const isLocalHost =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");

  let isHttps = false;
  if (forwardedProto) {
    isHttps = forwardedProto === "https";
  } else if (request?.nextUrl?.protocol) {
    isHttps = request.nextUrl.protocol === "https:";
  } else if (process.env.VERCEL === "1") {
    isHttps = true;
  } else {
    isHttps = process.env.NODE_ENV === "production" && !isLocalHost;
  }

  const useCrossSiteCookie =
    isHttps &&
    (process.env.ALLOW_CROSS_SITE_COOKIES === "true" ||
      host.endsWith(".run.app"));

  return { isHttps, useCrossSiteCookie };
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  request?: NextRequest
): void {
  const { isHttps, useCrossSiteCookie } = getCookieSecurityFlags(request);
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${SESSION_TTL_SECONDS}`,
    "HttpOnly",
    isHttps ? "Secure" : "",
    useCrossSiteCookie ? "SameSite=None" : "SameSite=Lax",
    useCrossSiteCookie ? "Partitioned" : "",
  ].filter(Boolean);

  response.headers.append("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(
  response: NextResponse,
  request?: NextRequest
): void {
  const { isHttps, useCrossSiteCookie } = getCookieSecurityFlags(request);
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    "Path=/",
    "Max-Age=0",
    "HttpOnly",
    isHttps ? "Secure" : "",
    useCrossSiteCookie ? "SameSite=None" : "SameSite=Lax",
    useCrossSiteCookie ? "Partitioned" : "",
  ].filter(Boolean);
  response.headers.append("Set-Cookie", parts.join("; "));
}

// Simple sliding-window rate limiter for login attempts (10 per 15 min per IP)
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return ip;
}

export function checkLoginRateLimit(request: NextRequest): { allowed: boolean; retryAfterSec: number } {
  if (!globalThis.__almuminLoginAttempts) {
    globalThis.__almuminLoginAttempts = new Map();
  }
  const store = globalThis.__almuminLoginAttempts;
  const key = getClientKey(request);
  const now = Date.now();
  const timestamps = (store.get(key) ?? []).filter((t) => now - t < LOGIN_WINDOW_MS);

  if (timestamps.length >= MAX_LOGIN_ATTEMPTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((LOGIN_WINDOW_MS - (now - oldest)) / 1000));
    store.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(request: NextRequest): void {
  if (!globalThis.__almuminLoginAttempts) {
    globalThis.__almuminLoginAttempts = new Map();
  }
  const store = globalThis.__almuminLoginAttempts;
  const key = getClientKey(request);
  const now = Date.now();
  const timestamps = (store.get(key) ?? []).filter((t) => now - t < LOGIN_WINDOW_MS);
  timestamps.push(now);
  store.set(key, timestamps);
}

export function clearFailedLogins(request: NextRequest): void {
  globalThis.__almuminLoginAttempts?.delete(getClientKey(request));
}
