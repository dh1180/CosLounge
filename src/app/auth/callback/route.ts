import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { syncVerifiedXIdentity } from "@/lib/supabase/x-identity";
import { resolvePublicOrigin, resolveSignInDestination, sanitizeRedirectPath } from "@/lib/security";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
  const code = searchParams.get("code");
  const linked = searchParams.get("linked");
  const rawNext = sanitizeRedirectPath(searchParams.get("next"));
  const nextPath =
    rawNext === "/login" || rawNext.startsWith("/login?") ? "/" : rawNext;

  const failed = (reason: string) => NextResponse.redirect(
    linked === "x" ? `${origin}/settings?x_linked=0` : `${origin}/login?auth_error=${reason}`
  );

  if (!code) {
    return failed("missing_code");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return failed("unavailable");
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return failed("exchange_failed");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return failed("exchange_failed");
  }

  const result = await syncVerifiedXIdentity(supabase, user).catch(() => ({ verified: false }));
  const next = new URL(`${origin}${nextPath}`);
  if (linked === "x") {
    if (!result.verified) next.pathname = "/settings";
    next.searchParams.set("x_linked", result.verified ? "1" : "0");
  }
  const destination = await resolveSignInDestination(
    supabase, user.id, `${next.pathname}${next.search}${next.hash}`
  );
  return NextResponse.redirect(`${origin}${destination}`);
}
