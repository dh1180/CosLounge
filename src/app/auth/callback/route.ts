import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { syncVerifiedXIdentity } from "@/lib/supabase/x-identity";
import { resolvePublicOrigin, sanitizeRedirectPath } from "@/lib/security";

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

  if (user) {
    // Sync verified X identity (both on fresh X login and after linkIdentity)
    await syncVerifiedXIdentity(supabase, user);

    const { data: profile } = await supabase
      .from("users")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile || profile.onboarding_completed === false) {
      const target =
        nextPath !== "/" && nextPath !== "/onboarding" ? `?next=${encodeURIComponent(nextPath)}` : "";
      return NextResponse.redirect(`${origin}/onboarding${target}`);
    }
  }

  if (linked === "x") {
    const sep = nextPath.includes("?") ? "&" : "?";
    return NextResponse.redirect(`${origin}${nextPath}${sep}x_linked=1`);
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
