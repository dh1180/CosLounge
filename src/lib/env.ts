export const APP_VERSION = "1.0.0";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://coslounge.com").replace(
    /\/+$/,
    ""
  );
}

export function getContactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@coslounge.com";
}

export function getSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url && /^https?:\/\//.test(url) ? url : null;
}

/**
 * Supports Supabase's modern publishable key (sb_publishable_...) with legacy anon key fallback.
 */
export function getSupabasePublishableKey(): string | null {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return key || null;
}

/**
 * Server-only privileged key (modern sb_secret_... or legacy service_role key).
 */
export function getSupabaseSecretKey(): string | null {
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key || null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

export function isSupabaseAdminConfigured(): boolean {
  return isSupabaseConfigured() && Boolean(getSupabaseSecretKey());
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim() &&
      process.env.R2_PUBLIC_URL?.trim()
  );
}

export function getStorageMode(): "r2" | "supabase" | "local" {
  if (isR2Configured()) return "r2";
  if (isSupabaseConfigured()) return "supabase";
  return "local";
}

export function getBackendMode(): "supabase" | "demo" {
  return isSupabaseConfigured() ? "supabase" : "demo";
}
