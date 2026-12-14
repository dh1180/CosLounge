import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolvePublicOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) {
      await supabase.auth.signOut();
    }
  }

  const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
  revalidatePath("/", "layout");
  return NextResponse.redirect(`${origin}/`, { status: 302 });
}
