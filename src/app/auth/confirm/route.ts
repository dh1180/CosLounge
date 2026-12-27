import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolvePublicOrigin, resolveSignInDestination, sanitizeRedirectPath } from "@/lib/security";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextPath = type === "recovery"
    ? "/auth/reset-password"
    : sanitizeRedirectPath(searchParams.get("next") ?? "/onboarding");

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/`);
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(`${origin}/login?auth_error=otp_expired`);
    }
    const destination = await resolveSignInDestination(supabase, data.user.id, nextPath);
    return NextResponse.redirect(`${origin}${destination}`);
  }

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${origin}/login?auth_error=invalid_link`);
  }

  const { data, error } = await supabase.auth.verifyOtp({
    type,
    token_hash: tokenHash,
  });

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?auth_error=otp_expired`);
  }

  const destination = await resolveSignInDestination(supabase, data.user.id, nextPath);
  return NextResponse.redirect(`${origin}${destination}`);
}
