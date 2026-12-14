import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublishableKey, getSupabaseUrl } from "@/lib/env";
import { resolvePublicOrigin, sanitizeRedirectPath } from "@/lib/security";

const PROTECTED_PREFIXES = ["/chat", "/settings", "/onboarding"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function refreshSupabaseSession(
  request: NextRequest
): Promise<NextResponse> {
  // Canonical domain enforcement: 308 redirect www.coslounge.com -> coslounge.com
  const rawHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host
  )
    .split(",")[0]
    ?.trim()
    .toLowerCase();

  if (rawHost === "www.coslounge.com") {
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(
      `https://coslounge.com${pathname}${search}`,
      308
    );
  }

  const isStagingHost = Boolean(rawHost && rawHost.endsWith(".up.railway.app"));

  let supabaseResponse = NextResponse.next({ request });
  if (isStagingHost) {
    supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        if (isStagingHost) {
          supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
        }
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        Object.entries(headers).forEach(([headerKey, headerValue]) =>
          supabaseResponse.headers.set(headerKey, headerValue)
        );
      },
    },
  });

  // IMPORTANT: Validate JWT claims via WebCrypto JWKS & refresh expired tokens
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!isAuthenticated && isProtectedPath(pathname)) {
    const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", `${pathname}${search}`);

    const redirectResponse = NextResponse.redirect(loginUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  if (isAuthenticated && pathname === "/login") {
    const rawNext = sanitizeRedirectPath(request.nextUrl.searchParams.get("next"));
    const nextPath =
      rawNext === "/login" || rawNext.startsWith("/login?") ? "/" : rawNext;
    const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
    const redirectResponse = NextResponse.redirect(`${origin}${nextPath}`);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return supabaseResponse;
}
