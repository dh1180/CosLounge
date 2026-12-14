import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { syncVerifiedXIdentity } from "@/lib/supabase/x-identity";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, verified: true, mode: "demo" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 }
    );
  }

  const result = await syncVerifiedXIdentity(supabase, user);
  return NextResponse.json({ ok: true, ...result });
}
