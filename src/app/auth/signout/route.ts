import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolvePublicOrigin } from "@/lib/security";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase.auth.getClaims();
    if (data?.claims?.sub) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return NextResponse.json({ error: "로그아웃하지 못했어요. 다시 시도해 주세요." }, { status: 503 });
      }
    }
  }

  const origin = resolvePublicOrigin(request.headers, request.nextUrl.origin);
  revalidatePath("/", "layout");
  return NextResponse.redirect(`${origin}/`, { status: 302 });
}
