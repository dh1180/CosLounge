import type { SupabaseClient } from "@supabase/supabase-js";

export const HANDLE_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const RESERVED_HANDLES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "callback",
  "chat",
  "community",
  "coslounge",
  "cosmeet",
  "events",
  "guidelines",
  "health",
  "help",
  "home",
  "login",
  "logout",
  "me",
  "onboarding",
  "partner",
  "privacy",
  "pro",
  "profile",
  "promo",
  "reports",
  "root",
  "saved",
  "search",
  "settings",
  "signup",
  "staff",
  "support",
  "system",
  "team",
  "terms",
  "u",
  "user",
  "users",
]);

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "");
}

export function literalHandlePattern(handle: string): string {
  return handle.replace(/[\\%_]/g, "\\$&");
}

export function validateHandle(raw: string): {
  ok: boolean;
  handle: string;
  reason?: string;
} {
  const handle = normalizeHandle(raw);
  if (!HANDLE_REGEX.test(handle)) {
    return {
      ok: false,
      handle,
      reason: "아이디는 영문, 숫자, 밑줄(_) 조합 3~20자로 입력해 주세요.",
    };
  }
  if (RESERVED_HANDLES.has(handle.toLowerCase())) {
    return {
      ok: false,
      handle,
      reason: "시스템 예약어로 사용할 수 없는 아이디입니다.",
    };
  }
  return { ok: true, handle };
}

/**
 * Allows only safe http/https URLs; blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeExternalUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

/**
 * Ensures internal post-auth redirects cannot bounce to external origins.
 */
export function sanitizeRedirectPath(raw?: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  if (/[\r\n\\]/.test(trimmed)) {
    return "/";
  }
  return trimmed;
}

export function signInDestination(raw: string | null, completed: boolean): string {
  const next = sanitizeRedirectPath(raw);
  const url = new URL(next, "https://coslounge.com");
  if (url.pathname === "/onboarding") {
    const nested = sanitizeRedirectPath(url.searchParams.get("next"));
    return completed ? onboardingReturnPath(nested) : next;
  }
  const safe = onboardingReturnPath(next);
  return completed || safe === "/auth/reset-password"
    ? safe
    : safe === "/" ? "/onboarding" : `/onboarding?next=${encodeURIComponent(safe)}`;
}

function onboardingReturnPath(next: string): string {
  const path = new URL(next, "https://coslounge.com").pathname;
  if (path === "/auth/reset-password") return path;
  return /^\/(?:onboarding|login|auth)(?:\/|$)/i.test(path) ? "/" : next;
}

// Treat a missing profile or read error as unconfirmed. The onboarding screen
// rechecks the hydrated profile and never overwrites a completed account.
export async function resolveSignInDestination(
  client: SupabaseClient,
  userId: string,
  next: string | null
): Promise<string> {
  if (next === "/auth/reset-password") return next;
  const { data, error } = await client.from("users")
    .select("onboarding_completed").eq("id", userId).maybeSingle();
  return signInDestination(next, !error && data?.onboarding_completed === true);
}

export function onboardingDestination(raw: string | null, handle: string): string {
  const next = sanitizeRedirectPath(raw);
  const path = new URL(next, "https://coslounge.com").pathname;
  if (next === "/" || /^\/(?:onboarding|login|auth)(?:\/|$)/i.test(path)) {
    return `/@${encodeURIComponent(normalizeHandle(handle))}`;
  }
  return next;
}

const SAFE_HOST_REGEX = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function isLoopbackHost(host: string): boolean {
  const hostname = host.replace(/:\d+$/, "").toLowerCase();
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

function firstHeaderValue(headers: Headers, name: string): string | null {
  const raw = headers.get(name);
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim();
  return first || null;
}

/**
 * Resolves the externally visible origin behind reverse proxies (Railway, Vercel, Cloudflare, etc.)
 * so Route Handlers and Proxy redirects never leak internal container hosts like localhost:8080.
 */
export function resolvePublicOrigin(
  headers: Headers,
  fallbackOrigin: string,
  options?: { siteUrl?: string | null; nodeEnv?: string }
): string {
  const forwardedProto = firstHeaderValue(headers, "x-forwarded-proto");
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : null;

  const forwardedHost = firstHeaderValue(headers, "x-forwarded-host");
  if (
    forwardedHost &&
    SAFE_HOST_REGEX.test(forwardedHost) &&
    !isLoopbackHost(forwardedHost)
  ) {
    return `${proto ?? "https"}://${forwardedHost}`;
  }

  const hostHeader = firstHeaderValue(headers, "host");
  if (
    hostHeader &&
    SAFE_HOST_REGEX.test(hostHeader) &&
    !isLoopbackHost(hostHeader)
  ) {
    return `${proto ?? "https"}://${hostHeader}`;
  }

  const nodeEnv = options?.nodeEnv ?? process.env.NODE_ENV;
  const siteUrl = options?.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL;
  try {
    const parsedFallback = new URL(fallbackOrigin);
    if (nodeEnv === "production" && isLoopbackHost(parsedFallback.host)) {
      if (siteUrl && /^https?:\/\//.test(siteUrl.trim())) {
        return siteUrl.trim().replace(/\/+$/, "");
      }
    }
    return parsedFallback.origin;
  } catch {
    if (siteUrl && /^https?:\/\//.test(siteUrl.trim())) {
      return siteUrl.trim().replace(/\/+$/, "");
    }
    return fallbackOrigin;
  }
}

export type AllowedImageMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/gif";

/**
 * Verifies actual image file signature (magic bytes) rather than trusting client Content-Type.
 */
export function detectImageMime(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // GIF: "GIF87a" or "GIF89a"
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function mimeToExtension(mime: AllowedImageMime): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
  }
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; remaining: number; resetAt: number } {
  // Periodic pruning to avoid unbounded memory growth on long-running instances
  if (rateBuckets.size > 2000) {
    for (const [bucketKey, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(bucketKey);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    rateBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Normalizes a social handle or profile URL (X / Instagram) into `@username`.
 */
export function normalizeSocialHandle(
  raw?: string | null,
  platform: "x" | "instagram" = "x"
): string | undefined {
  if (!raw) return undefined;
  let value = raw.trim();
  if (!value) return undefined;

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      const seg = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      value = seg;
    } catch {
      return undefined;
    }
  }

  value = value.replace(/^@+/, "").trim();
  if (!value) return undefined;

  const pattern =
    platform === "x" ? /^[a-zA-Z0-9_]{1,15}$/ : /^[a-zA-Z0-9_.]{1,30}$/;
  if (!pattern.test(value)) return undefined;
  return `@${value}`;
}

export function buildXProfileUrl(raw?: string | null): string | null {
  const normalized = normalizeSocialHandle(raw, "x");
  if (!normalized) return null;
  return `https://x.com/${normalized.slice(1)}`;
}

export function buildInstagramProfileUrl(raw?: string | null): string | null {
  const normalized = normalizeSocialHandle(raw, "instagram");
  if (!normalized) return null;
  return `https://instagram.com/${normalized.slice(1)}`;
}

/**
 * Upgrades Twitter/X low-res `_normal` avatars (48x48) to crisp `_400x400`.
 */
export function upgradeAvatarUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("pbs.twimg.com")) {
    return trimmed.replace(/_normal(\.[a-zA-Z0-9]+)$/, "_400x400$1");
  }
  return trimmed;
}
