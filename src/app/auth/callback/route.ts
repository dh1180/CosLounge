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

  if (!code) {
    return NextResponse.redirect(`${origin}/login?auth_error=missing_code`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?auth_error=exchange_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?auth_error=exchange_failed`);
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
