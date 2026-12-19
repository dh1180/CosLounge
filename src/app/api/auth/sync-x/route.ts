import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { syncVerifiedXIdentity } from "@/lib/supabase/x-identity";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, verified: false, mode: "demo" }, { status: 503 });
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

  const result = await syncVerifiedXIdentity(supabase, user).catch(() => ({ verified: false }));
  if (!result.verified) {
    return NextResponse.json({
      ok: false, verified: false, error: "X 계정 인증 정보를 확인하거나 저장하지 못했습니다.",
    }, { status: 409 });
  }
  return NextResponse.json({ ok: true, ...result });
}
